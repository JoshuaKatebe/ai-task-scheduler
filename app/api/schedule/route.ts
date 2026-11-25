import { NextResponse } from "next/server";
import { getTodayDateString, handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { getCommitmentsForDate } from "@/lib/scheduler/engine";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const scheduleDate = searchParams.get("date") || getTodayDateString();

    const store = getDataStore();
    const [blocks, tasks, commitments, preferences, realignmentLogs] =
      await Promise.all([
        store.listScheduleBlocks(user.id, scheduleDate),
        store.listTasks(user.id),
        store.listCommitments(user.id),
        store.getPreferences(user.id),
        store.listRealignmentLogs(user.id, scheduleDate),
      ]);

    const scheduledTaskIds = new Set(
      blocks
        .filter((b) => b.blockType === "task" && b.taskId)
        .map((b) => b.taskId as string)
    );

    const pendingOrDeferredTasks = tasks.filter(
      (t) =>
        t.status !== "completed" &&
        t.status !== "skipped" &&
        !scheduledTaskIds.has(t.id)
    );

    const dayCommitments = getCommitmentsForDate(commitments, scheduleDate);

    return NextResponse.json({
      scheduleDate,
      blocks,
      tasks,
      pendingOrDeferredTasks,
      dayCommitments,
      preferences,
      realignmentLogs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
