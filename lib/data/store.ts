import { isDatabaseConfigured } from "@/db";
import type {
  EvaluationResponse,
  FixedCommitment,
  RealignmentLog,
  Reminder,
  ScheduleBlock,
  Task,
  UserPreferences,
  UserRecord,
} from "@/lib/types";
import { LocalJsonStore } from "@/lib/data/local-store";
import { NeonStore } from "@/lib/data/neon-store";

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  category: Task["category"];
  deadline: string;
  estimatedMinutes: number;
  userPriority: Task["userPriority"];
  aiPriorityScore?: number | null;
  aiRationale?: string | null;
  cognitiveLoad?: Task["cognitiveLoad"];
  status?: Task["status"];
}

export interface DataStore {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createLocalUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    regNo?: string | null;
  }): Promise<UserRecord>;

  ensureUserDefaults(userId: string): Promise<void>;
  getPreferences(userId: string): Promise<UserPreferences>;
  updatePreferences(
    userId: string,
    patch: Partial<Omit<UserPreferences, "id" | "userId" | "updatedAt">>
  ): Promise<UserPreferences>;

  listTasks(userId: string): Promise<Task[]>;
  getTaskById(userId: string, id: string): Promise<Task | null>;
  createTask(userId: string, input: CreateTaskInput): Promise<Task>;
  updateTask(
    userId: string,
    id: string,
    patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>
  ): Promise<Task | null>;
  updateManyTasks(
    userId: string,
    updates: Array<{
      id: string;
      patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>;
    }>
  ): Promise<void>;
  deleteTask(userId: string, id: string): Promise<boolean>;

  listCommitments(userId: string): Promise<FixedCommitment[]>;
  createCommitment(
    userId: string,
    input: Omit<FixedCommitment, "id" | "userId" | "createdAt">
  ): Promise<FixedCommitment>;
  updateCommitment(
    userId: string,
    id: string,
    patch: Partial<Omit<FixedCommitment, "id" | "userId" | "createdAt">>
  ): Promise<FixedCommitment | null>;
  deleteCommitment(userId: string, id: string): Promise<boolean>;

  listScheduleBlocks(
    userId: string,
    scheduleDate?: string
  ): Promise<ScheduleBlock[]>;
  replaceScheduleBlocksForDate(
    userId: string,
    scheduleDate: string,
    blocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock[]>;
  updateScheduleBlock(
    userId: string,
    id: string,
    patch: Partial<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock | null>;

  listRealignmentLogs(
    userId: string,
    scheduleDate?: string
  ): Promise<RealignmentLog[]>;
  createRealignmentLog(
    userId: string,
    input: Omit<RealignmentLog, "id" | "userId" | "createdAt">
  ): Promise<RealignmentLog>;

  listReminders(userId: string): Promise<Reminder[]>;
  replaceRemindersForDate(
    userId: string,
    scheduleDate: string,
    items: Array<Omit<Reminder, "id" | "userId" | "createdAt">>
  ): Promise<Reminder[]>;
  markReminderRead(
    userId: string,
    id: string,
    isRead: boolean
  ): Promise<Reminder | null>;
  markAllRemindersRead(userId: string): Promise<void>;

  listEvaluations(userId: string): Promise<EvaluationResponse[]>;
  createEvaluation(
    userId: string,
    input: Omit<EvaluationResponse, "id" | "userId" | "createdAt">
  ): Promise<EvaluationResponse>;
}

let localStore: LocalJsonStore | null = null;
let neonStore: NeonStore | null = null;

export function getDataStore(): DataStore {
  if (isDatabaseConfigured()) {
    if (!neonStore) {
      neonStore = new NeonStore();
    }
    return neonStore;
  }

  if (!localStore) {
    localStore = new LocalJsonStore();
  }
  return localStore;
}
