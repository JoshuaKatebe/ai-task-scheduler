import { NextResponse } from "next/server";
import {
  generateScheduleExplanation,
  prioritizeTasks,
} from "@/lib/ai/bedrock";
import { getTodayDateString, handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import {
  computeScheduleDiff,
  generateDailySchedule,
  minutesToTime,
  timeToMinutes,
} from "@/lib/scheduler/engine";
import { realignScheduleSchema } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const rawBody = await request.json();
    const parsed = realignScheduleSchema.parse({
      ...rawBody,
      scheduleDate: rawBody.scheduleDate || getTodayDateString(),
    });

    const store = getDataStore();
    const [existingTasks, commitments, preferences, existingBlocks] =
      await Promise.all([
        store.listTasks(user.id),
        store.listCommitments(user.id),
        store.getPreferences(user.id),
        store.listScheduleBlocks(user.id, parsed.scheduleDate),
      ]);

    const dayStartMins = timeToMinutes(preferences.dayStartTime);
    const dayEndMins = timeToMinutes(preferences.dayEndTime);
    let allTasks = [...existingTasks];
    let triggerTaskId = parsed.triggerTaskId ?? null;

    const targetBlock = parsed.triggerBlockId
      ? existingBlocks.find((b) => b.id === parsed.triggerBlockId)
      : triggerTaskId
        ? existingBlocks.find(
            (b) => b.blockType === "task" && b.taskId === triggerTaskId
          )
        : undefined;

    if (!triggerTaskId && targetBlock?.taskId) {
      triggerTaskId = targetBlock.taskId;
    }

    // Determine start cursor for remaining-day optimization
    let startFromMinutes = parsed.currentTimeOverride
      ? timeToMinutes(parsed.currentTimeOverride)
      : dayStartMins;

    // Preserve completed blocks; adjust or unlock affected block
    const lockedBlocks = existingBlocks
      .filter((b) => b.blockType === "task" && b.status === "completed")
      .map((b) => ({ ...b }));

    if (parsed.triggerEvent === "completed_early" && targetBlock) {
      const blockStart = timeToMinutes(targetBlock.startTime);
      const blockEnd = timeToMinutes(targetBlock.endTime);
      const plannedDuration = Math.max(15, blockEnd - blockStart);
      const actualMins =
        parsed.actualMinutesSpent ?? Math.max(15, Math.round(plannedDuration * 0.7));
      const newEndMins = Math.min(blockEnd, blockStart + actualMins);

      lockedBlocks.push({
        ...targetBlock,
        endTime: minutesToTime(newEndMins),
        status: "completed",
      });

      if (triggerTaskId) {
        await store.updateTask(user.id, triggerTaskId, {
          status: "completed",
          actualMinutes: actualMins,
        });
        allTasks = allTasks.map((t) =>
          t.id === triggerTaskId
            ? { ...t, status: "completed", actualMinutes: actualMins }
            : t
        );
      }

      startFromMinutes = Math.max(startFromMinutes, newEndMins);
    } else if (parsed.triggerEvent === "task_delayed") {
      const delayMins = parsed.delayMinutes ?? 30;
      const anchorStart = targetBlock
        ? timeToMinutes(targetBlock.startTime)
        : startFromMinutes;
      startFromMinutes = Math.min(dayEndMins - 15, anchorStart + delayMins);

      if (triggerTaskId) {
        await store.updateTask(user.id, triggerTaskId, { status: "delayed" });
        allTasks = allTasks.map((t) =>
          t.id === triggerTaskId ? { ...t, status: "delayed" } : t
        );
      }
    } else if (parsed.triggerEvent === "task_skipped" && triggerTaskId) {
      await store.updateTask(user.id, triggerTaskId, { status: "skipped" });
      allTasks = allTasks.map((t) =>
        t.id === triggerTaskId ? { ...t, status: "skipped" } : t
      );
      if (targetBlock) {
        startFromMinutes = Math.max(
          startFromMinutes,
          timeToMinutes(targetBlock.startTime)
        );
      }
    } else if (parsed.triggerEvent === "task_added" && parsed.newTask) {
      const created = await store.createTask(user.id, {
        title: parsed.newTask.title,
        description: parsed.newTask.description ?? null,
        category: parsed.newTask.category,
        deadline: new Date(parsed.newTask.deadline).toISOString(),
        estimatedMinutes: parsed.newTask.estimatedMinutes,
        userPriority: parsed.newTask.userPriority,
      });
      triggerTaskId = created.id;
      allTasks = [created, ...allTasks];

      // If no override given, start from the latest completed block or day start
      if (!parsed.currentTimeOverride && lockedBlocks.length > 0) {
        const latestLockedEnd = Math.max(
          ...lockedBlocks.map((b) => timeToMinutes(b.endTime))
        );
        startFromMinutes = Math.max(startFromMinutes, latestLockedEnd);
      }
    }

    // Keep startFromMinutes past any already-completed blocks so nothing overlaps
    if (lockedBlocks.length > 0) {
      const maxLockedEnd = Math.max(
        ...lockedBlocks.map((b) => timeToMinutes(b.endTime))
      );
      if (parsed.triggerEvent !== "completed_early") {
        startFromMinutes = Math.max(startFromMinutes, maxLockedEnd);
      }
    }

    // Re-score active tasks via Bedrock / local fallback
    const prioritization = await prioritizeTasks(allTasks);
    const scoreMap = new Map(
      prioritization.items.map((item) => [item.taskId, item])
    );

    const rescoredTasks = allTasks.map((task) => {
      const score = scoreMap.get(task.id);
      if (!score) return task;
      return {
        ...task,
        aiPriorityScore: score.aiPriorityScore,
        aiRationale: score.rationale,
        cognitiveLoad: score.cognitiveLoad,
      };
    });

    const latestVersion = existingBlocks.reduce(
      (max, b) => Math.max(max, b.scheduleVersion),
      0
    );

    const solved = generateDailySchedule({
      scheduleDate: parsed.scheduleDate,
      preferences,
      fixedCommitments: commitments,
      lockedBlocks,
      tasks: rescoredTasks,
      startFromMinutes,
      scheduleVersion: latestVersion + 1,
    });

    const diff = computeScheduleDiff(
      existingBlocks,
      solved.blocks,
      parsed.triggerEvent
    );

    const explanation = await generateScheduleExplanation({
      mode: "realign",
      scheduleDate: parsed.scheduleDate,
      triggerEvent: parsed.triggerEvent,
      blocks: solved.blocks,
      unscheduledTasks: solved.unscheduledTasks,
      diff,
    });

    // Update task statuses and scores
    const scheduledSet = new Set(solved.scheduledTaskIds);
    const taskUpdates = rescoredTasks
      .filter((t) => t.status !== "completed" && t.status !== "skipped")
      .map((t) => ({
        id: t.id,
        patch: {
          aiPriorityScore: t.aiPriorityScore,
          aiRationale: t.aiRationale,
          cognitiveLoad: t.cognitiveLoad,
          status: scheduledSet.has(t.id)
            ? ("scheduled" as const)
            : t.status === "delayed"
              ? ("delayed" as const)
              : ("pending" as const),
        },
      }));

    await store.updateManyTasks(user.id, taskUpdates);

    const savedBlocks = await store.replaceScheduleBlocksForDate(
      user.id,
      parsed.scheduleDate,
      solved.blocks
    );

    await store.replaceRemindersForDate(
      user.id,
      parsed.scheduleDate,
      solved.reminders
    );

    const log = await store.createRealignmentLog(user.id, {
      scheduleDate: parsed.scheduleDate,
      triggerEvent: parsed.triggerEvent,
      triggerTaskId,
      aiSummary: explanation.summary,
      changesJson: diff,
    });

    return NextResponse.json({
      scheduleDate: parsed.scheduleDate,
      blocks: savedBlocks,
      unscheduledTasks: solved.unscheduledTasks,
      diff,
      aiSummary: explanation.summary,
      aiProvider: prioritization.provider,
      log,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
