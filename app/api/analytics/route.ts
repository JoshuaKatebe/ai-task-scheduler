import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { timeToMinutes } from "@/lib/scheduler/engine";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();

    const [tasks, blocks, logs, evaluations] = await Promise.all([
      store.listTasks(user.id),
      store.listScheduleBlocks(user.id),
      store.listRealignmentLogs(user.id),
      store.listEvaluations(user.id),
    ]);

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "completed").length;
    const delayedOrSkippedTasks = tasks.filter(
      (t) => t.status === "delayed" || t.status === "skipped"
    ).length;

    const taskBlocks = blocks.filter((b) => b.blockType === "task");
    const completedTaskBlocks = taskBlocks.filter(
      (b) => b.status === "completed"
    );

    const totalPlannedMinutes = taskBlocks.reduce(
      (acc, b) =>
        acc + Math.max(0, timeToMinutes(b.endTime) - timeToMinutes(b.startTime)),
      0
    );
    const totalCompletedMinutes = completedTaskBlocks.reduce(
      (acc, b) =>
        acc + Math.max(0, timeToMinutes(b.endTime) - timeToMinutes(b.startTime)),
      0
    );

    const adherenceRate =
      taskBlocks.length > 0
        ? Math.round((completedTaskBlocks.length / taskBlocks.length) * 100)
        : 0;
    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Group tasks by category
    const categoryMap = new Map<
      string,
      { category: string; total: number; completed: number; minutes: number }
    >();
    for (const task of tasks) {
      const curr = categoryMap.get(task.category) ?? {
        category: task.category,
        total: 0,
        completed: 0,
        minutes: 0,
      };
      curr.total += 1;
      if (task.status === "completed") curr.completed += 1;
      curr.minutes += task.estimatedMinutes;
      categoryMap.set(task.category, curr);
    }

    // Group schedule blocks by date (planned vs completed hours)
    const dateMap = new Map<
      string,
      { date: string; plannedHours: number; completedHours: number }
    >();
    for (const block of taskBlocks) {
      const durationHours =
        Math.max(0, timeToMinutes(block.endTime) - timeToMinutes(block.startTime)) /
        60;
      const curr = dateMap.get(block.scheduleDate) ?? {
        date: block.scheduleDate,
        plannedHours: 0,
        completedHours: 0,
      };
      curr.plannedHours = Number((curr.plannedHours + durationHours).toFixed(2));
      if (block.status === "completed") {
        curr.completedHours = Number(
          (curr.completedHours + durationHours).toFixed(2)
        );
      }
      dateMap.set(block.scheduleDate, curr);
    }

    // Realignment triggers breakdown
    const triggerMap = new Map<string, number>();
    for (const log of logs) {
      triggerMap.set(
        log.triggerEvent,
        (triggerMap.get(log.triggerEvent) ?? 0) + 1
      );
    }

    const avgEval =
      evaluations.length > 0
        ? {
            scheduleAccuracy: Number(
              (
                evaluations.reduce((s, e) => s + e.scheduleAccuracyScore, 0) /
                evaluations.length
              ).toFixed(2)
            ),
            usability: Number(
              (
                evaluations.reduce((s, e) => s + e.usabilityScore, 0) /
                evaluations.length
              ).toFixed(2)
            ),
            realignmentHelpfulness: Number(
              (
                evaluations.reduce((s, e) => s + e.realignmentHelpfulness, 0) /
                evaluations.length
              ).toFixed(2)
            ),
          }
        : null;

    return NextResponse.json({
      summary: {
        totalTasks,
        completedTasks,
        delayedOrSkippedTasks,
        completionRate,
        adherenceRate,
        totalPlannedHours: Number((totalPlannedMinutes / 60).toFixed(1)),
        totalCompletedHours: Number((totalCompletedMinutes / 60).toFixed(1)),
        totalRealignments: logs.length,
        avgEvaluation: avgEval,
      },
      tasksByCategory: Array.from(categoryMap.values()),
      dailyHours: Array.from(dateMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
      realignmentTriggers: Array.from(triggerMap.entries()).map(
        ([trigger, count]) => ({ trigger, count })
      ),
      evaluations,
      recentLogs: logs.slice(0, 10),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
