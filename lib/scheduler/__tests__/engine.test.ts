import { describe, expect, it } from "vitest";
import {
  computeScheduleDiff,
  generateDailySchedule,
  minutesToTime,
  subtractIntervals,
  timeToMinutes,
} from "@/lib/scheduler/engine";
import type { FixedCommitment, ScheduleBlock, Task } from "@/lib/types";

const basePreferences = {
  dayStartTime: "08:00",
  dayEndTime: "20:00",
  defaultBreakMinutes: 15,
  maxFocusBlockMinutes: 90,
};

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    userId: "u1",
    title: "Study Task",
    description: null,
    category: "academic",
    deadline: "2026-11-25T18:00:00.000Z",
    estimatedMinutes: 60,
    actualMinutes: null,
    userPriority: "high",
    aiPriorityScore: 80,
    aiRationale: "High priority",
    cognitiveLoad: "deep",
    status: "pending",
    createdAt: "2026-11-24T06:00:00.000Z",
    updatedAt: "2026-11-24T06:00:00.000Z",
    ...overrides,
  };
}

function makeCommitment(
  overrides: Partial<FixedCommitment> = {}
): FixedCommitment {
  return {
    id: "c1",
    userId: "u1",
    title: "Lecture",
    category: "lecture",
    isRecurring: false,
    dayOfWeek: null,
    specificDate: "2026-11-24",
    startTime: "09:00",
    endTime: "10:30",
    createdAt: "2026-11-24T06:00:00.000Z",
    ...overrides,
  };
}

describe("scheduler engine", () => {
  it("subtracts overlapping busy intervals cleanly", () => {
    const free = subtractIntervals(
      { start: timeToMinutes("08:00"), end: timeToMinutes("17:00") },
      [
        { start: timeToMinutes("09:00"), end: timeToMinutes("10:30") },
        { start: timeToMinutes("10:00"), end: timeToMinutes("11:00") },
        { start: timeToMinutes("13:00"), end: timeToMinutes("14:00") },
      ]
    );

    expect(free).toEqual([
      { start: 480, end: 540 }, // 08:00 - 09:00
      { start: 660, end: 780 }, // 11:00 - 13:00
      { start: 840, end: 1020 }, // 14:00 - 17:00
    ]);
  });

  it("never overlaps tasks with fixed commitments or other blocks", () => {
    const result = generateDailySchedule({
      scheduleDate: "2026-11-24",
      preferences: basePreferences,
      fixedCommitments: [
        makeCommitment({ id: "c1", startTime: "09:00", endTime: "10:30" }),
        makeCommitment({
          id: "c2",
          title: "Lab",
          startTime: "13:00",
          endTime: "15:00",
        }),
      ],
      tasks: [
        makeTask({ id: "t1", title: "Assignment A", estimatedMinutes: 90, aiPriorityScore: 92 }),
        makeTask({ id: "t2", title: "Quiz Prep B", estimatedMinutes: 60, aiPriorityScore: 84 }),
        makeTask({ id: "t3", title: "Reading C", estimatedMinutes: 45, aiPriorityScore: 70 }),
      ],
    });

    const sorted = [...result.blocks].sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    for (let i = 1; i < sorted.length; i++) {
      expect(timeToMinutes(sorted[i].startTime)).toBeGreaterThanOrEqual(
        timeToMinutes(sorted[i - 1].endTime)
      );
    }
    expect(result.scheduledTaskIds).toEqual(["t1", "t2", "t3"]);
  });

  it("splits long tasks beyond maxFocusBlockMinutes and inserts breaks", () => {
    const result = generateDailySchedule({
      scheduleDate: "2026-11-24",
      preferences: {
        ...basePreferences,
        dayStartTime: "08:00",
        dayEndTime: "13:00",
      },
      fixedCommitments: [],
      tasks: [
        makeTask({
          id: "t_long",
          title: "Capstone Draft",
          estimatedMinutes: 150,
          aiPriorityScore: 95,
        }),
      ],
    });

    const taskBlocks = result.blocks.filter((b) => b.blockType === "task");
    const breakBlocks = result.blocks.filter((b) => b.blockType === "break");

    expect(taskBlocks).toHaveLength(2);
    expect(taskBlocks[0].title).toContain("Part 1");
    expect(taskBlocks[1].title).toContain("Part 2");
    expect(breakBlocks.length).toBeGreaterThanOrEqual(1);
    expect(taskBlocks[0].startTime).toBe("08:00");
    expect(taskBlocks[0].endTime).toBe("09:30");
    expect(breakBlocks[0].startTime).toBe("09:30");
    expect(breakBlocks[0].endTime).toBe("09:45");
    expect(taskBlocks[1].startTime).toBe("09:45");
    expect(taskBlocks[1].endTime).toBe("10:45");
  });

  it("handles adaptive realignment when time shifts forward and tasks are skipped", () => {
    const previousBlocks: ScheduleBlock[] = [
      {
        id: "b1",
        userId: "u1",
        taskId: "t1",
        fixedCommitmentId: null,
        title: "Task 1",
        category: "academic",
        priority: "high",
        aiPriorityScore: 90,
        aiRationale: null,
        scheduleDate: "2026-11-24",
        startTime: "08:00",
        endTime: "09:00",
        blockType: "task",
        status: "planned",
        aiNotes: null,
        scheduleVersion: 1,
        createdAt: "2026-11-24T06:00:00.000Z",
      },
      {
        id: "b2",
        userId: "u1",
        taskId: "t2",
        fixedCommitmentId: null,
        title: "Task 2",
        category: "exam",
        priority: "high",
        aiPriorityScore: 85,
        aiRationale: null,
        scheduleDate: "2026-11-24",
        startTime: "10:30",
        endTime: "11:30",
        blockType: "task",
        status: "planned",
        aiNotes: null,
        scheduleVersion: 1,
        createdAt: "2026-11-24T06:00:00.000Z",
      },
    ];

    // Simulate skipping t1 and delaying t2 starting from 11:00
    const realigned = generateDailySchedule({
      scheduleDate: "2026-11-24",
      preferences: basePreferences,
      fixedCommitments: [],
      startFromMinutes: timeToMinutes("11:00"),
      tasks: [
        makeTask({ id: "t1", title: "Task 1", status: "skipped", aiPriorityScore: 90 }),
        makeTask({ id: "t2", title: "Task 2", status: "delayed", aiPriorityScore: 85 }),
        makeTask({ id: "t3", title: "Urgent Task 3", status: "pending", aiPriorityScore: 99 }),
      ],
      scheduleVersion: 2,
    });

    const diff = computeScheduleDiff(previousBlocks, realigned.blocks, "task_added");
    expect(realigned.blocks[0].title).toBe("Urgent Task 3");
    expect(realigned.blocks[0].startTime).toBe("11:00");
    expect(diff.some((d) => d.taskId === "t3" && d.type === "added")).toBe(true);
    expect(diff.some((d) => d.taskId === "t2" && d.type === "moved")).toBe(true);
    expect(diff.some((d) => d.taskId === "t1" && d.type === "deferred")).toBe(true);
  });

  it("flags deadline risk when remaining time is insufficient", () => {
    const result = generateDailySchedule({
      scheduleDate: "2026-11-24",
      preferences: {
        ...basePreferences,
        dayStartTime: "18:00",
        dayEndTime: "19:00",
      },
      fixedCommitments: [],
      now: new Date("2026-11-24T18:00:00.000Z"),
      tasks: [
        makeTask({
          id: "t1",
          title: "Huge Paper",
          estimatedMinutes: 180,
          deadline: "2026-11-24T22:00:00.000Z",
          aiPriorityScore: 95,
        }),
      ],
    });

    expect(result.unscheduledTasks).toHaveLength(1);
    expect(result.unscheduledTasks[0].deadlineRisk).toBe(true);
    expect(result.unscheduledTasks[0].estimatedMinutes).toBe(120);
    expect(minutesToTime(1140)).toBe("19:00");
  });
});
