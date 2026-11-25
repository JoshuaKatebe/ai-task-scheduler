import { z } from "zod";

export const TASK_CATEGORIES = [
  "academic",
  "assignment",
  "exam",
  "group_work",
  "personal",
] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "critical"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = [
  "pending",
  "scheduled",
  "in_progress",
  "completed",
  "delayed",
  "skipped",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const COGNITIVE_LOADS = ["deep", "moderate", "light"] as const;
export type CognitiveLoad = (typeof COGNITIVE_LOADS)[number];

export const COMMITMENT_CATEGORIES = [
  "lecture",
  "lab",
  "church",
  "club",
  "personal",
  "other",
] as const;
export type CommitmentCategory = (typeof COMMITMENT_CATEGORIES)[number];

export const BLOCK_TYPES = ["task", "fixed", "break"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const BLOCK_STATUSES = [
  "planned",
  "in_progress",
  "completed",
  "delayed",
  "skipped",
] as const;
export type BlockStatus = (typeof BLOCK_STATUSES)[number];

export const REALIGNMENT_TRIGGERS = [
  "task_delayed",
  "task_skipped",
  "completed_early",
  "task_added",
  "manual_replan",
] as const;
export type RealignmentTrigger = (typeof REALIGNMENT_TRIGGERS)[number];

export const REMINDER_TYPES = ["block_start", "deadline_approaching"] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash?: string | null;
  regNo?: string | null;
  createdAt: string;
}

export interface UserPreferences {
  id: string;
  userId: string;
  dayStartTime: string; // HH:MM
  dayEndTime: string; // HH:MM
  defaultBreakMinutes: number;
  maxFocusBlockMinutes: number;
  timezone: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  deadline: string; // ISO string
  estimatedMinutes: number;
  actualMinutes: number | null;
  userPriority: TaskPriority;
  aiPriorityScore: number | null;
  aiRationale: string | null;
  cognitiveLoad: CognitiveLoad | null;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FixedCommitment {
  id: string;
  userId: string;
  title: string;
  category: CommitmentCategory;
  isRecurring: boolean;
  dayOfWeek: number | null; // 0 = Sunday .. 6 = Saturday
  specificDate: string | null; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  createdAt: string;
}

export interface ScheduleBlock {
  id: string;
  userId: string;
  taskId: string | null;
  fixedCommitmentId: string | null;
  title: string;
  category: string;
  priority: TaskPriority | null;
  aiPriorityScore: number | null;
  aiRationale: string | null;
  scheduleDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  blockType: BlockType;
  status: BlockStatus;
  aiNotes: string | null;
  scheduleVersion: number;
  createdAt: string;
}

export interface ScheduleDiffItem {
  type: "moved" | "added" | "removed" | "deferred" | "shortened" | "completed";
  taskId: string | null;
  title: string;
  fromTime?: string;
  toTime?: string;
  reason: string;
}

export interface RealignmentLog {
  id: string;
  userId: string;
  scheduleDate: string;
  triggerEvent: RealignmentTrigger;
  triggerTaskId: string | null;
  aiSummary: string;
  changesJson: ScheduleDiffItem[];
  createdAt: string;
}

export interface Reminder {
  id: string;
  userId: string;
  taskId: string | null;
  scheduleBlockId: string | null;
  title: string;
  remindAt: string; // ISO string
  type: ReminderType;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface EvaluationResponse {
  id: string;
  userId: string;
  scheduleAccuracyScore: number;
  usabilityScore: number;
  realignmentHelpfulness: number;
  notes: string | null;
  createdAt: string;
}

export interface SystemStatus {
  storageMode: "neon" | "local-fallback";
  aiMode: "bedrock" | "local-fallback";
  bedrockModelId: string;
  user: Omit<UserRecord, "passwordHash"> | null;
}

export interface UnscheduledTaskItem {
  taskId: string;
  title: string;
  estimatedMinutes: number;
  aiPriorityScore: number;
  deadline: string;
  deadlineRisk: boolean;
  reason: string;
}

// Zod validation schemas for API routes
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.enum(TASK_CATEGORIES).default("academic"),
  deadline: z.string().min(1, "Deadline is required"),
  estimatedMinutes: z.coerce.number().int().min(10).max(600),
  userPriority: z.enum(TASK_PRIORITIES).default("medium"),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.enum(TASK_CATEGORIES).optional(),
  deadline: z.string().min(1).optional(),
  estimatedMinutes: z.coerce.number().int().min(10).max(600).optional(),
  actualMinutes: z.coerce.number().int().min(1).max(1200).nullable().optional(),
  userPriority: z.enum(TASK_PRIORITIES).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  aiPriorityScore: z.number().min(0).max(100).nullable().optional(),
  aiRationale: z.string().nullable().optional(),
  cognitiveLoad: z.enum(COGNITIVE_LOADS).nullable().optional(),
});

export const createCommitmentSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(160),
    category: z.enum(COMMITMENT_CATEGORIES).default("lecture"),
    isRecurring: z.boolean().default(true),
    dayOfWeek: z.coerce.number().int().min(0).max(6).nullable().optional(),
    specificDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const updateCommitmentSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  category: z.enum(COMMITMENT_CATEGORIES).optional(),
  isRecurring: z.boolean().optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).nullable().optional(),
  specificDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const updatePreferencesSchema = z
  .object({
    dayStartTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    dayEndTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    defaultBreakMinutes: z.coerce.number().int().min(0).max(60).optional(),
    maxFocusBlockMinutes: z.coerce.number().int().min(20).max(240).optional(),
    timezone: z.string().min(1).max(80).optional(),
  })
  .refine(
    (data) =>
      !data.dayStartTime ||
      !data.dayEndTime ||
      data.dayStartTime < data.dayEndTime,
    {
      message: "Day end time must be after day start time",
      path: ["dayEndTime"],
    }
  );

export const generateScheduleSchema = z.object({
  scheduleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTimeOverride: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const realignScheduleSchema = z.object({
  scheduleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  triggerEvent: z.enum(REALIGNMENT_TRIGGERS),
  triggerTaskId: z.string().nullable().optional(),
  triggerBlockId: z.string().nullable().optional(),
  delayMinutes: z.coerce.number().int().min(5).max(480).optional(),
  actualMinutesSpent: z.coerce.number().int().min(1).max(600).optional(),
  currentTimeOverride: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  newTask: createTaskSchema.optional(),
});

export const createEvaluationSchema = z.object({
  scheduleAccuracyScore: z.coerce.number().int().min(1).max(5),
  usabilityScore: z.coerce.number().int().min(1).max(5),
  realignmentHelpfulness: z.coerce.number().int().min(1).max(5),
  notes: z.string().trim().max(1500).nullable().optional(),
});
