import type {
  FixedCommitment,
  RealignmentTrigger,
  Reminder,
  ScheduleBlock,
  ScheduleDiffItem,
  Task,
  UnscheduledTaskItem,
  UserPreferences,
} from "@/lib/types";

export interface TimeInterval {
  start: number; // minutes from midnight [0..1440]
  end: number;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getDayOfWeekFromDate(scheduleDate: string): number {
  const [year, month, day] = scheduleDate.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1).getDay();
}

export function subtractIntervals(
  base: TimeInterval,
  busyIntervals: TimeInterval[]
): TimeInterval[] {
  if (base.end <= base.start) return [];

  const sortedBusy = [...busyIntervals]
    .map((b) => ({
      start: Math.max(base.start, b.start),
      end: Math.min(base.end, b.end),
    }))
    .filter((b) => b.end > b.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  // Merge overlapping busy intervals
  const merged: TimeInterval[] = [];
  for (const interval of sortedBusy) {
    const last = merged[merged.length - 1];
    if (!last || interval.start > last.end) {
      merged.push({ ...interval });
    } else {
      last.end = Math.max(last.end, interval.end);
    }
  }

  const free: TimeInterval[] = [];
  let cursor = base.start;
  for (const busy of merged) {
    if (busy.start > cursor) {
      free.push({ start: cursor, end: busy.start });
    }
    cursor = Math.max(cursor, busy.end);
  }
  if (cursor < base.end) {
    free.push({ start: cursor, end: base.end });
  }
  return free;
}

export interface GenerateScheduleInput {
  scheduleDate: string;
  preferences: Pick<
    UserPreferences,
    | "dayStartTime"
    | "dayEndTime"
    | "defaultBreakMinutes"
    | "maxFocusBlockMinutes"
  >;
  fixedCommitments: FixedCommitment[];
  lockedBlocks?: ScheduleBlock[];
  tasks: Task[];
  startFromMinutes?: number;
  scheduleVersion?: number;
  now?: Date;
}

export interface GenerateScheduleResult {
  blocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>;
  unscheduledTasks: UnscheduledTaskItem[];
  reminders: Array<Omit<Reminder, "id" | "userId" | "createdAt">>;
  scheduledTaskIds: string[];
}

export function getCommitmentsForDate(
  fixedCommitments: FixedCommitment[],
  scheduleDate: string
): FixedCommitment[] {
  const dow = getDayOfWeekFromDate(scheduleDate);
  return fixedCommitments.filter((c) => {
    if (c.isRecurring) {
      return c.dayOfWeek === dow;
    }
    return c.specificDate === scheduleDate;
  });
}

function buildIsoForDateAndMinutes(
  scheduleDate: string,
  minutes: number
): string {
  const [year, month, day] = scheduleDate.split("-").map(Number);
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return new Date(year, (month ?? 1) - 1, day ?? 1, h, m, 0, 0).toISOString();
}

export function generateDailySchedule(
  input: GenerateScheduleInput
): GenerateScheduleResult {
  const version = input.scheduleVersion ?? 1;
  const dayStart = timeToMinutes(input.preferences.dayStartTime);
  const dayEnd = timeToMinutes(input.preferences.dayEndTime);
  const planningStart = Math.max(dayStart, input.startFromMinutes ?? dayStart);
  const breakMinutes = Math.max(0, input.preferences.defaultBreakMinutes);
  const maxFocus = Math.max(20, input.preferences.maxFocusBlockMinutes);

  const dayCommitments = getCommitmentsForDate(
    input.fixedCommitments,
    input.scheduleDate
  );

  const lockedBlocks = (input.lockedBlocks ?? []).filter(
    (b) => b.scheduleDate === input.scheduleDate && b.blockType !== "fixed"
  );

  // Convert fixed commitments into non-negotiable schedule blocks
  const fixedBlocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">> =
    dayCommitments.map((c) => ({
      taskId: null,
      fixedCommitmentId: c.id,
      title: c.title,
      category: c.category,
      priority: null,
      aiPriorityScore: null,
      aiRationale: "Fixed student commitment",
      scheduleDate: input.scheduleDate,
      startTime: c.startTime,
      endTime: c.endTime,
      blockType: "fixed",
      status: "planned",
      aiNotes: null,
      scheduleVersion: version,
    }));

  const lockedMapped: Array<
    Omit<ScheduleBlock, "id" | "userId" | "createdAt">
  > = lockedBlocks.map((b) => ({
    taskId: b.taskId,
    fixedCommitmentId: b.fixedCommitmentId,
    title: b.title,
    category: b.category,
    priority: b.priority,
    aiPriorityScore: b.aiPriorityScore,
    aiRationale: b.aiRationale,
    scheduleDate: b.scheduleDate,
    startTime: b.startTime,
    endTime: b.endTime,
    blockType: b.blockType,
    status: b.status,
    aiNotes: b.aiNotes,
    scheduleVersion: version,
  }));

  const busyIntervals: TimeInterval[] = [
    ...dayCommitments.map((c) => ({
      start: timeToMinutes(c.startTime),
      end: timeToMinutes(c.endTime),
    })),
    ...lockedBlocks.map((b) => ({
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
    })),
  ];

  // Free intervals available from planningStart to dayEnd
  const freeIntervals = subtractIntervals(
    { start: planningStart, end: dayEnd },
    busyIntervals
  );

  // Already-completed or in-progress task minutes should reduce remaining need
  const completedTaskIds = new Set(
    lockedBlocks
      .filter((b) => b.taskId && b.status === "completed")
      .map((b) => b.taskId as string)
  );

  const candidateTasks = input.tasks
    .filter(
      (t) =>
        t.status !== "completed" &&
        t.status !== "skipped" &&
        !completedTaskIds.has(t.id)
    )
    .sort((a, b) => {
      const scoreA = a.aiPriorityScore ?? 50;
      const scoreB = b.aiPriorityScore ?? 50;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });

  const generatedTaskBlocks: Array<
    Omit<ScheduleBlock, "id" | "userId" | "createdAt">
  > = [];
  const generatedBreakBlocks: Array<
    Omit<ScheduleBlock, "id" | "userId" | "createdAt">
  > = [];
  const unscheduledTasks: UnscheduledTaskItem[] = [];
  const scheduledTaskIds = new Set<string>();

  // Maintain mutable cursors inside each free interval
  const slots = freeIntervals.map((interval) => ({ ...interval }));
  const nowMs = (input.now ?? new Date()).getTime();
  const endOfTodayMs = new Date(`${input.scheduleDate}T23:59:59`).getTime();

  for (const task of candidateTasks) {
    let remaining = task.estimatedMinutes;
    let partIndex = 1;
    const totalPartsEstimate = Math.ceil(task.estimatedMinutes / maxFocus);

    let slotIdx = 0;
    while (slotIdx < slots.length && remaining > 0) {
      const slot = slots[slotIdx];
      const available = slot.end - slot.start;
      // Avoid tiny fragments under 15 minutes unless task itself is shorter
      const minUsable = Math.min(15, remaining);
      if (available < minUsable) {
        slotIdx += 1;
        continue;
      }

      const chunkDuration = Math.min(remaining, maxFocus, available);
      const blockStart = slot.start;
      const blockEnd = blockStart + chunkDuration;

      const partSuffix =
        totalPartsEstimate > 1 && chunkDuration < task.estimatedMinutes
          ? ` (Part ${partIndex})`
          : "";

      generatedTaskBlocks.push({
        taskId: task.id,
        fixedCommitmentId: null,
        title: `${task.title}${partSuffix}`,
        category: task.category,
        priority: task.userPriority,
        aiPriorityScore: task.aiPriorityScore ?? 50,
        aiRationale: task.aiRationale,
        scheduleDate: input.scheduleDate,
        startTime: minutesToTime(blockStart),
        endTime: minutesToTime(blockEnd),
        blockType: "task",
        status: "planned",
        aiNotes:
          task.cognitiveLoad === "deep"
            ? "Deep focus session"
            : task.cognitiveLoad === "light"
              ? "Light routine block"
              : null,
        scheduleVersion: version,
      });

      scheduledTaskIds.add(task.id);
      remaining -= chunkDuration;
      partIndex += 1;

      // Advance slot cursor and insert recovery break if room remains
      let nextStart = blockEnd;
      if (breakMinutes > 0 && slot.end - nextStart >= breakMinutes + 15) {
        generatedBreakBlocks.push({
          taskId: null,
          fixedCommitmentId: null,
          title: "Recovery Break",
          category: "break",
          priority: null,
          aiPriorityScore: null,
          aiRationale: "Scheduled transition buffer between focus sessions",
          scheduleDate: input.scheduleDate,
          startTime: minutesToTime(nextStart),
          endTime: minutesToTime(nextStart + breakMinutes),
          blockType: "break",
          status: "planned",
          aiNotes: null,
          scheduleVersion: version,
        });
        nextStart += breakMinutes;
      }

      slot.start = nextStart;
      if (slot.end - slot.start < 15) {
        slotIdx += 1;
      }
    }

    if (remaining > 0) {
      const deadlineMs = new Date(task.deadline).getTime();
      const deadlineRisk = deadlineMs <= endOfTodayMs || deadlineMs - nowMs <= 24 * 3600 * 1000;
      unscheduledTasks.push({
        taskId: task.id,
        title: task.title,
        estimatedMinutes: remaining,
        aiPriorityScore: task.aiPriorityScore ?? 50,
        deadline: task.deadline,
        deadlineRisk,
        reason:
          remaining < task.estimatedMinutes
            ? `${remaining} min remaining could not fit before ${input.preferences.dayEndTime}.`
            : `Insufficient open time before ${input.preferences.dayEndTime}.`,
      });
    }
  }

  const allBlocks = [
    ...lockedMapped,
    ...fixedBlocks,
    ...generatedTaskBlocks,
    ...generatedBreakBlocks,
  ].sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Build reminders for scheduled task blocks (10 min prior) & urgent deadlines
  const generatedReminders: Array<Omit<Reminder, "id" | "userId" | "createdAt">> =
    [];

  for (const block of generatedTaskBlocks) {
    const startMins = timeToMinutes(block.startTime);
    const remindMins = Math.max(0, startMins - 10);
    generatedReminders.push({
      taskId: block.taskId,
      scheduleBlockId: null,
      title: `Upcoming Focus Block: ${block.title}`,
      remindAt: buildIsoForDateAndMinutes(input.scheduleDate, remindMins),
      type: "block_start",
      message: `Scheduled from ${block.startTime} to ${block.endTime}.`,
      isRead: false,
    });
  }

  for (const riskItem of unscheduledTasks.filter((u) => u.deadlineRisk)) {
    generatedReminders.push({
      taskId: riskItem.taskId,
      scheduleBlockId: null,
      title: `Deadline Risk: ${riskItem.title}`,
      remindAt: new Date(Math.max(nowMs, Date.now())).toISOString(),
      type: "deadline_approaching",
      message: riskItem.reason,
      isRead: false,
    });
  }

  return {
    blocks: allBlocks,
    unscheduledTasks,
    reminders: generatedReminders,
    scheduledTaskIds: Array.from(scheduledTaskIds),
  };
}

export function computeScheduleDiff(
  previousBlocks: ScheduleBlock[],
  nextBlocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>,
  triggerEvent?: RealignmentTrigger
): ScheduleDiffItem[] {
  const prevTaskMap = new Map<string, ScheduleBlock>();
  for (const b of previousBlocks) {
    if (b.blockType === "task" && b.taskId && !prevTaskMap.has(b.taskId)) {
      prevTaskMap.set(b.taskId, b);
    }
  }

  const nextTaskMap = new Map<
    string,
    Omit<ScheduleBlock, "id" | "userId" | "createdAt">
  >();
  for (const b of nextBlocks) {
    if (b.blockType === "task" && b.taskId && !nextTaskMap.has(b.taskId)) {
      nextTaskMap.set(b.taskId, b);
    }
  }

  const diff: ScheduleDiffItem[] = [];

  for (const [taskId, nextBlock] of nextTaskMap.entries()) {
    const prevBlock = prevTaskMap.get(taskId);
    const nextRange = `${nextBlock.startTime}-${nextBlock.endTime}`;
    if (!prevBlock) {
      diff.push({
        type: "added",
        taskId,
        title: nextBlock.title,
        toTime: nextRange,
        reason:
          triggerEvent === "task_added"
            ? "Inserted into priority queue and scheduled today"
            : "Promoted into open schedule window",
      });
      continue;
    }

    const prevRange = `${prevBlock.startTime}-${prevBlock.endTime}`;
    if (nextBlock.status === "completed" && prevBlock.status !== "completed") {
      diff.push({
        type: "completed",
        taskId,
        title: nextBlock.title,
        fromTime: prevRange,
        toTime: nextRange,
        reason: "Marked completed and locked",
      });
    } else if (prevRange !== nextRange) {
      diff.push({
        type: "moved",
        taskId,
        title: nextBlock.title,
        fromTime: prevRange,
        toTime: nextRange,
        reason: "Realigned around updated availability",
      });
    }
  }

  for (const [taskId, prevBlock] of prevTaskMap.entries()) {
    if (!nextTaskMap.has(taskId)) {
      diff.push({
        type: prevBlock.status === "skipped" ? "removed" : "deferred",
        taskId,
        title: prevBlock.title,
        fromTime: `${prevBlock.startTime}-${prevBlock.endTime}`,
        reason: "Deferred beyond today's remaining free windows",
      });
    }
  }

  return diff;
}
