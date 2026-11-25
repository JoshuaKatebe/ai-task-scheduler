import { NextResponse } from "next/server";
import {
  generateScheduleExplanation,
  prioritizeTasks,
} from "@/lib/ai/bedrock";
import { getTodayDateString, handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { generateDailySchedule, timeToMinutes } from "@/lib/scheduler/engine";
import { generateScheduleSchema } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const rawBody = await request.json().catch(() => ({}));
    const parsed = generateScheduleSchema.parse({
      scheduleDate: rawBody.scheduleDate || getTodayDateString(),
      startTimeOverride: rawBody.startTimeOverride,
    });

    const store = getDataStore();
    const [allTasks, commitments, preferences, existingBlocks] =
      await Promise.all([
        store.listTasks(user.id),
        store.listCommitments(user.id),
        store.getPreferences(user.id),
        store.listScheduleBlocks(user.id, parsed.scheduleDate),
      ]);

    // Score all active tasks via Bedrock (or local fallback)
    const prioritization = await prioritizeTasks(allTasks);
    const scoreMap = new Map(
      prioritization.items.map((item) => [item.taskId, item])
    );

    const updatedTasks = allTasks.map((task) => {
      const score = scoreMap.get(task.id);
      if (!score) return task;
      return {
        ...task,
        aiPriorityScore: score.aiPriorityScore,
        aiRationale: score.rationale,
        cognitiveLoad: score.cognitiveLoad,
      };
    });

    // Preserve completed blocks on this date
    const lockedBlocks = existingBlocks.filter(
      (b) => b.blockType === "task" && b.status === "completed"
    );

    const latestVersion = existingBlocks.reduce(
      (max, b) => Math.max(max, b.scheduleVersion),
      0
    );

    const solved = generateDailySchedule({
      scheduleDate: parsed.scheduleDate,
      preferences,
      fixedCommitments: commitments,
      lockedBlocks,
      tasks: updatedTasks,
      startFromMinutes: parsed.startTimeOverride
        ? timeToMinutes(parsed.startTimeOverride)
        : undefined,
      scheduleVersion: latestVersion + 1,
    });

    // Persist updated task scores + scheduled status
    const scheduledSet = new Set(solved.scheduledTaskIds);
    const taskUpdates = updatedTasks
      .filter((t) => t.status !== "completed" && t.status !== "skipped")
      .map((t) => ({
        id: t.id,
        patch: {
          aiPriorityScore: t.aiPriorityScore,
          aiRationale: t.aiRationale,
          cognitiveLoad: t.cognitiveLoad,
          status: scheduledSet.has(t.id)
            ? ("scheduled" as const)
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

    const explanation = await generateScheduleExplanation({
      mode: "generate",
      scheduleDate: parsed.scheduleDate,
      blocks: solved.blocks,
      unscheduledTasks: solved.unscheduledTasks,
    });

    return NextResponse.json({
      scheduleDate: parsed.scheduleDate,
      blocks: savedBlocks,
      unscheduledTasks: solved.unscheduledTasks,
      aiSummary: explanation.summary,
      aiProvider: prioritization.provider,
      modelId: prioritization.modelId,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
