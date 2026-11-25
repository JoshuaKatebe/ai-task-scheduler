import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  createInitialSeedData,
  type LocalDatabaseSnapshot,
} from "@/lib/data/seed-data";
import type { CreateTaskInput, DataStore } from "@/lib/data/store";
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

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "local-db.json");

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
}

export class LocalJsonStore implements DataStore {
  private readSnapshot(): LocalDatabaseSnapshot {
    if (!fs.existsSync(DB_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const initial = createInitialSeedData();
      this.writeSnapshot(initial);
      return initial;
    }

    try {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(raw) as LocalDatabaseSnapshot;
    } catch {
      const initial = createInitialSeedData();
      this.writeSnapshot(initial);
      return initial;
    }
  }

  private writeSnapshot(snapshot: LocalDatabaseSnapshot): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tempFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(snapshot, null, 2), "utf-8");
    fs.renameSync(tempFile, DB_FILE);
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const db = this.readSnapshot();
    const normalized = email.trim().toLowerCase();
    return (
      db.users.find((u) => u.email.toLowerCase() === normalized) ?? null
    );
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const db = this.readSnapshot();
    return db.users.find((u) => u.id === id) ?? null;
  }

  async createLocalUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    regNo?: string | null;
  }): Promise<UserRecord> {
    const db = this.readSnapshot();
    const nowIso = new Date().toISOString();
    const normalized = input.email.trim().toLowerCase();

    const user: UserRecord = {
      id: makeId("user"),
      name: input.name.trim(),
      email: normalized,
      passwordHash: input.passwordHash,
      regNo: input.regNo ?? null,
      createdAt: nowIso,
    };

    db.users.push(user);
    db.preferences.push({
      id: makeId("pref"),
      userId: user.id,
      dayStartTime: "07:30",
      dayEndTime: "22:00",
      defaultBreakMinutes: 15,
      maxFocusBlockMinutes: 90,
      timezone: "Africa/Lusaka",
      updatedAt: nowIso,
    });
    this.writeSnapshot(db);
    return user;
  }

  async ensureUserDefaults(userId: string): Promise<void> {
    const db = this.readSnapshot();
    const existing = db.preferences.find((p) => p.userId === userId);
    if (!existing) {
      db.preferences.push({
        id: makeId("pref"),
        userId,
        dayStartTime: "07:30",
        dayEndTime: "22:00",
        defaultBreakMinutes: 15,
        maxFocusBlockMinutes: 90,
        timezone: "Africa/Lusaka",
        updatedAt: new Date().toISOString(),
      });
      this.writeSnapshot(db);
    }
  }

  async getPreferences(userId: string): Promise<UserPreferences> {
    await this.ensureUserDefaults(userId);
    const db = this.readSnapshot();
    const pref = db.preferences.find((p) => p.userId === userId);
    if (!pref) {
      throw new Error("Failed to load user preferences");
    }
    return pref;
  }

  async updatePreferences(
    userId: string,
    patch: Partial<Omit<UserPreferences, "id" | "userId" | "updatedAt">>
  ): Promise<UserPreferences> {
    await this.ensureUserDefaults(userId);
    const db = this.readSnapshot();
    const idx = db.preferences.findIndex((p) => p.userId === userId);
    const updated: UserPreferences = {
      ...db.preferences[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    db.preferences[idx] = updated;
    this.writeSnapshot(db);
    return updated;
  }

  async listTasks(userId: string): Promise<Task[]> {
    const db = this.readSnapshot();
    return db.tasks
      .filter((t) => t.userId === userId)
      .sort((a, b) => {
        const scoreDiff = (b.aiPriorityScore ?? 0) - (a.aiPriorityScore ?? 0);
        if (scoreDiff !== 0) return scoreDiff;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }

  async getTaskById(userId: string, id: string): Promise<Task | null> {
    const db = this.readSnapshot();
    return db.tasks.find((t) => t.userId === userId && t.id === id) ?? null;
  }

  async createTask(userId: string, input: CreateTaskInput): Promise<Task> {
    const db = this.readSnapshot();
    const nowIso = new Date().toISOString();
    const task: Task = {
      id: makeId("task"),
      userId,
      title: input.title,
      description: input.description ?? null,
      category: input.category,
      deadline: input.deadline,
      estimatedMinutes: input.estimatedMinutes,
      actualMinutes: null,
      userPriority: input.userPriority,
      aiPriorityScore: input.aiPriorityScore ?? null,
      aiRationale: input.aiRationale ?? null,
      cognitiveLoad: input.cognitiveLoad ?? null,
      status: input.status ?? "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.tasks.push(task);
    this.writeSnapshot(db);
    return task;
  }

  async updateTask(
    userId: string,
    id: string,
    patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>
  ): Promise<Task | null> {
    const db = this.readSnapshot();
    const idx = db.tasks.findIndex((t) => t.userId === userId && t.id === id);
    if (idx === -1) return null;
    const updated: Task = {
      ...db.tasks[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[idx] = updated;
    this.writeSnapshot(db);
    return updated;
  }

  async updateManyTasks(
    userId: string,
    updates: Array<{
      id: string;
      patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>;
    }>
  ): Promise<void> {
    const db = this.readSnapshot();
    const nowIso = new Date().toISOString();
    const map = new Map(updates.map((u) => [u.id, u.patch]));
    db.tasks = db.tasks.map((task) => {
      if (task.userId !== userId) return task;
      const patch = map.get(task.id);
      if (!patch) return task;
      return { ...task, ...patch, updatedAt: nowIso };
    });
    this.writeSnapshot(db);
  }

  async deleteTask(userId: string, id: string): Promise<boolean> {
    const db = this.readSnapshot();
    const before = db.tasks.length;
    db.tasks = db.tasks.filter((t) => !(t.userId === userId && t.id === id));
    if (db.tasks.length === before) return false;
    db.scheduleBlocks = db.scheduleBlocks.filter(
      (b) => !(b.userId === userId && b.taskId === id)
    );
    db.reminders = db.reminders.filter(
      (r) => !(r.userId === userId && r.taskId === id)
    );
    this.writeSnapshot(db);
    return true;
  }

  async listCommitments(userId: string): Promise<FixedCommitment[]> {
    const db = this.readSnapshot();
    return db.fixedCommitments
      .filter((c) => c.userId === userId)
      .sort((a, b) => {
        const dowA = a.dayOfWeek ?? 99;
        const dowB = b.dayOfWeek ?? 99;
        if (dowA !== dowB) return dowA - dowB;
        return a.startTime.localeCompare(b.startTime);
      });
  }

  async createCommitment(
    userId: string,
    input: Omit<FixedCommitment, "id" | "userId" | "createdAt">
  ): Promise<FixedCommitment> {
    const db = this.readSnapshot();
    const item: FixedCommitment = {
      id: makeId("fix"),
      userId,
      ...input,
      createdAt: new Date().toISOString(),
    };
    db.fixedCommitments.push(item);
    this.writeSnapshot(db);
    return item;
  }

  async updateCommitment(
    userId: string,
    id: string,
    patch: Partial<Omit<FixedCommitment, "id" | "userId" | "createdAt">>
  ): Promise<FixedCommitment | null> {
    const db = this.readSnapshot();
    const idx = db.fixedCommitments.findIndex(
      (c) => c.userId === userId && c.id === id
    );
    if (idx === -1) return null;
    const updated: FixedCommitment = {
      ...db.fixedCommitments[idx],
      ...patch,
    };
    db.fixedCommitments[idx] = updated;
    this.writeSnapshot(db);
    return updated;
  }

  async deleteCommitment(userId: string, id: string): Promise<boolean> {
    const db = this.readSnapshot();
    const before = db.fixedCommitments.length;
    db.fixedCommitments = db.fixedCommitments.filter(
      (c) => !(c.userId === userId && c.id === id)
    );
    if (db.fixedCommitments.length === before) return false;
    this.writeSnapshot(db);
    return true;
  }

  async listScheduleBlocks(
    userId: string,
    scheduleDate?: string
  ): Promise<ScheduleBlock[]> {
    const db = this.readSnapshot();
    return db.scheduleBlocks
      .filter(
        (b) =>
          b.userId === userId &&
          (!scheduleDate || b.scheduleDate === scheduleDate)
      )
      .sort((a, b) => {
        if (a.scheduleDate !== b.scheduleDate) {
          return a.scheduleDate.localeCompare(b.scheduleDate);
        }
        return a.startTime.localeCompare(b.startTime);
      });
  }

  async replaceScheduleBlocksForDate(
    userId: string,
    scheduleDate: string,
    blocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock[]> {
    const db = this.readSnapshot();
    const nowIso = new Date().toISOString();
    db.scheduleBlocks = db.scheduleBlocks.filter(
      (b) => !(b.userId === userId && b.scheduleDate === scheduleDate)
    );
    const created: ScheduleBlock[] = blocks.map((b) => ({
      ...b,
      id: makeId("blk"),
      userId,
      createdAt: nowIso,
    }));
    db.scheduleBlocks.push(...created);
    this.writeSnapshot(db);
    return created.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  async updateScheduleBlock(
    userId: string,
    id: string,
    patch: Partial<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock | null> {
    const db = this.readSnapshot();
    const idx = db.scheduleBlocks.findIndex(
      (b) => b.userId === userId && b.id === id
    );
    if (idx === -1) return null;
    const updated: ScheduleBlock = {
      ...db.scheduleBlocks[idx],
      ...patch,
    };
    db.scheduleBlocks[idx] = updated;
    this.writeSnapshot(db);
    return updated;
  }

  async listRealignmentLogs(
    userId: string,
    scheduleDate?: string
  ): Promise<RealignmentLog[]> {
    const db = this.readSnapshot();
    return db.realignmentLogs
      .filter(
        (l) =>
          l.userId === userId &&
          (!scheduleDate || l.scheduleDate === scheduleDate)
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async createRealignmentLog(
    userId: string,
    input: Omit<RealignmentLog, "id" | "userId" | "createdAt">
  ): Promise<RealignmentLog> {
    const db = this.readSnapshot();
    const log: RealignmentLog = {
      id: makeId("realign"),
      userId,
      ...input,
      createdAt: new Date().toISOString(),
    };
    db.realignmentLogs.push(log);
    this.writeSnapshot(db);
    return log;
  }

  async listReminders(userId: string): Promise<Reminder[]> {
    const db = this.readSnapshot();
    return db.reminders
      .filter((r) => r.userId === userId)
      .sort(
        (a, b) =>
          new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()
      );
  }

  async replaceRemindersForDate(
    userId: string,
    scheduleDate: string,
    items: Array<Omit<Reminder, "id" | "userId" | "createdAt">>
  ): Promise<Reminder[]> {
    const db = this.readSnapshot();
    const nowIso = new Date().toISOString();
    // Preserve read reminders and reminders for other dates
    db.reminders = db.reminders.filter((r) => {
      if (r.userId !== userId) return true;
      return r.isRead || !r.remindAt.startsWith(scheduleDate);
    });
    const created: Reminder[] = items.map((item) => ({
      ...item,
      id: makeId("rem"),
      userId,
      createdAt: nowIso,
    }));
    db.reminders.push(...created);
    this.writeSnapshot(db);
    return this.listReminders(userId);
  }

  async markReminderRead(
    userId: string,
    id: string,
    isRead: boolean
  ): Promise<Reminder | null> {
    const db = this.readSnapshot();
    const idx = db.reminders.findIndex(
      (r) => r.userId === userId && r.id === id
    );
    if (idx === -1) return null;
    db.reminders[idx] = { ...db.reminders[idx], isRead };
    this.writeSnapshot(db);
    return db.reminders[idx];
  }

  async markAllRemindersRead(userId: string): Promise<void> {
    const db = this.readSnapshot();
    db.reminders = db.reminders.map((r) =>
      r.userId === userId ? { ...r, isRead: true } : r
    );
    this.writeSnapshot(db);
  }

  async listEvaluations(userId: string): Promise<EvaluationResponse[]> {
    const db = this.readSnapshot();
    return db.evaluationResponses
      .filter((e) => e.userId === userId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async createEvaluation(
    userId: string,
    input: Omit<EvaluationResponse, "id" | "userId" | "createdAt">
  ): Promise<EvaluationResponse> {
    const db = this.readSnapshot();
    const item: EvaluationResponse = {
      id: makeId("eval"),
      userId,
      ...input,
      createdAt: new Date().toISOString(),
    };
    db.evaluationResponses.push(item);
    this.writeSnapshot(db);
    return item;
  }
}
