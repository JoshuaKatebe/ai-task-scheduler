import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  evaluationResponses,
  fixedCommitments,
  realignmentLogs,
  reminders,
  scheduleBlocks,
  tasks,
  user,
  userPreferences,
} from "@/db/schema";
import type { CreateTaskInput, DataStore } from "@/lib/data/store";
import type {
  BlockStatus,
  BlockType,
  CognitiveLoad,
  CommitmentCategory,
  EvaluationResponse,
  FixedCommitment,
  RealignmentLog,
  RealignmentTrigger,
  Reminder,
  ReminderType,
  ScheduleBlock,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  UserPreferences,
  UserRecord,
} from "@/lib/types";

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
}

function mapUser(row: typeof user.$inferSelect): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    regNo: row.regNo,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapPreferences(
  row: typeof userPreferences.$inferSelect
): UserPreferences {
  return {
    id: row.id,
    userId: row.userId,
    dayStartTime: row.dayStartTime,
    dayEndTime: row.dayEndTime,
    defaultBreakMinutes: row.defaultBreakMinutes,
    maxFocusBlockMinutes: row.maxFocusBlockMinutes,
    timezone: row.timezone,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    category: row.category as TaskCategory,
    deadline: row.deadline.toISOString(),
    estimatedMinutes: row.estimatedMinutes,
    actualMinutes: row.actualMinutes,
    userPriority: row.userPriority as TaskPriority,
    aiPriorityScore: row.aiPriorityScore,
    aiRationale: row.aiRationale,
    cognitiveLoad: (row.cognitiveLoad as CognitiveLoad | null) ?? null,
    status: row.status as TaskStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapCommitment(
  row: typeof fixedCommitments.$inferSelect
): FixedCommitment {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    category: row.category as CommitmentCategory,
    isRecurring: row.isRecurring,
    dayOfWeek: row.dayOfWeek,
    specificDate: row.specificDate,
    startTime: row.startTime,
    endTime: row.endTime,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapBlock(row: typeof scheduleBlocks.$inferSelect): ScheduleBlock {
  return {
    id: row.id,
    userId: row.userId,
    taskId: row.taskId,
    fixedCommitmentId: row.fixedCommitmentId,
    title: row.title,
    category: row.category,
    priority: (row.priority as TaskPriority | null) ?? null,
    aiPriorityScore: row.aiPriorityScore,
    aiRationale: row.aiRationale,
    scheduleDate: row.scheduleDate,
    startTime: row.startTime,
    endTime: row.endTime,
    blockType: row.blockType as BlockType,
    status: row.status as BlockStatus,
    aiNotes: row.aiNotes,
    scheduleVersion: row.scheduleVersion,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapRealignmentLog(
  row: typeof realignmentLogs.$inferSelect
): RealignmentLog {
  return {
    id: row.id,
    userId: row.userId,
    scheduleDate: row.scheduleDate,
    triggerEvent: row.triggerEvent as RealignmentTrigger,
    triggerTaskId: row.triggerTaskId,
    aiSummary: row.aiSummary,
    changesJson: row.changesJson,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapReminder(row: typeof reminders.$inferSelect): Reminder {
  return {
    id: row.id,
    userId: row.userId,
    taskId: row.taskId,
    scheduleBlockId: row.scheduleBlockId,
    title: row.title,
    remindAt: row.remindAt.toISOString(),
    type: row.type as ReminderType,
    message: row.message,
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapEvaluation(
  row: typeof evaluationResponses.$inferSelect
): EvaluationResponse {
  return {
    id: row.id,
    userId: row.userId,
    scheduleAccuracyScore: row.scheduleAccuracyScore,
    usabilityScore: row.usabilityScore,
    realignmentHelpfulness: row.realignmentHelpfulness,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

export class NeonStore implements DataStore {
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(user)
      .where(eq(user.email, email.trim().toLowerCase()))
      .limit(1);
    return rows[0] ? mapUser(rows[0]) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const db = getDb();
    const rows = await db.select().from(user).where(eq(user.id, id)).limit(1);
    return rows[0] ? mapUser(rows[0]) : null;
  }

  async createLocalUser(): Promise<UserRecord> {
    throw new Error(
      "createLocalUser is not used when Better Auth + NeonDB is active"
    );
  }

  async ensureUserDefaults(userId: string): Promise<void> {
    const db = getDb();
    const existing = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(userPreferences).values({
        id: makeId("pref"),
        userId,
        dayStartTime: "07:30",
        dayEndTime: "22:00",
        defaultBreakMinutes: 15,
        maxFocusBlockMinutes: 90,
        timezone: "Africa/Lusaka",
      });
    }
  }

  async getPreferences(userId: string): Promise<UserPreferences> {
    await this.ensureUserDefaults(userId);
    const db = getDb();
    const rows = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    return mapPreferences(rows[0]);
  }

  async updatePreferences(
    userId: string,
    patch: Partial<Omit<UserPreferences, "id" | "userId" | "updatedAt">>
  ): Promise<UserPreferences> {
    await this.ensureUserDefaults(userId);
    const db = getDb();
    const rows = await db
      .update(userPreferences)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(userPreferences.userId, userId))
      .returning();
    return mapPreferences(rows[0]);
  }

  async listTasks(userId: string): Promise<Task[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(desc(tasks.aiPriorityScore), asc(tasks.deadline));
    return rows.map(mapTask);
  }

  async getTaskById(userId: string, id: string): Promise<Task | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.id, id)))
      .limit(1);
    return rows[0] ? mapTask(rows[0]) : null;
  }

  async createTask(userId: string, input: CreateTaskInput): Promise<Task> {
    const db = getDb();
    const rows = await db
      .insert(tasks)
      .values({
        id: makeId("task"),
        userId,
        title: input.title,
        description: input.description ?? null,
        category: input.category,
        deadline: new Date(input.deadline),
        estimatedMinutes: input.estimatedMinutes,
        userPriority: input.userPriority,
        aiPriorityScore: input.aiPriorityScore ?? null,
        aiRationale: input.aiRationale ?? null,
        cognitiveLoad: input.cognitiveLoad ?? null,
        status: input.status ?? "pending",
      })
      .returning();
    return mapTask(rows[0]);
  }

  async updateTask(
    userId: string,
    id: string,
    patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>
  ): Promise<Task | null> {
    const db = getDb();
    const values: Partial<typeof tasks.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (patch.title !== undefined) values.title = patch.title;
    if (patch.description !== undefined) values.description = patch.description;
    if (patch.category !== undefined) values.category = patch.category;
    if (patch.deadline !== undefined) values.deadline = new Date(patch.deadline);
    if (patch.estimatedMinutes !== undefined)
      values.estimatedMinutes = patch.estimatedMinutes;
    if (patch.actualMinutes !== undefined)
      values.actualMinutes = patch.actualMinutes;
    if (patch.userPriority !== undefined)
      values.userPriority = patch.userPriority;
    if (patch.aiPriorityScore !== undefined)
      values.aiPriorityScore = patch.aiPriorityScore;
    if (patch.aiRationale !== undefined) values.aiRationale = patch.aiRationale;
    if (patch.cognitiveLoad !== undefined)
      values.cognitiveLoad = patch.cognitiveLoad;
    if (patch.status !== undefined) values.status = patch.status;

    const rows = await db
      .update(tasks)
      .set(values)
      .where(and(eq(tasks.userId, userId), eq(tasks.id, id)))
      .returning();
    return rows[0] ? mapTask(rows[0]) : null;
  }

  async updateManyTasks(
    userId: string,
    updates: Array<{
      id: string;
      patch: Partial<Omit<Task, "id" | "userId" | "createdAt">>;
    }>
  ): Promise<void> {
    for (const item of updates) {
      await this.updateTask(userId, item.id, item.patch);
    }
  }

  async deleteTask(userId: string, id: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.id, id)))
      .returning({ id: tasks.id });
    return deleted.length > 0;
  }

  async listCommitments(userId: string): Promise<FixedCommitment[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(fixedCommitments)
      .where(eq(fixedCommitments.userId, userId))
      .orderBy(asc(fixedCommitments.dayOfWeek), asc(fixedCommitments.startTime));
    return rows.map(mapCommitment);
  }

  async createCommitment(
    userId: string,
    input: Omit<FixedCommitment, "id" | "userId" | "createdAt">
  ): Promise<FixedCommitment> {
    const db = getDb();
    const rows = await db
      .insert(fixedCommitments)
      .values({
        id: makeId("fix"),
        userId,
        ...input,
      })
      .returning();
    return mapCommitment(rows[0]);
  }

  async updateCommitment(
    userId: string,
    id: string,
    patch: Partial<Omit<FixedCommitment, "id" | "userId" | "createdAt">>
  ): Promise<FixedCommitment | null> {
    const db = getDb();
    const rows = await db
      .update(fixedCommitments)
      .set(patch)
      .where(
        and(eq(fixedCommitments.userId, userId), eq(fixedCommitments.id, id))
      )
      .returning();
    return rows[0] ? mapCommitment(rows[0]) : null;
  }

  async deleteCommitment(userId: string, id: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(fixedCommitments)
      .where(
        and(eq(fixedCommitments.userId, userId), eq(fixedCommitments.id, id))
      )
      .returning({ id: fixedCommitments.id });
    return deleted.length > 0;
  }

  async listScheduleBlocks(
    userId: string,
    scheduleDate?: string
  ): Promise<ScheduleBlock[]> {
    const db = getDb();
    const condition = scheduleDate
      ? and(
          eq(scheduleBlocks.userId, userId),
          eq(scheduleBlocks.scheduleDate, scheduleDate)
        )
      : eq(scheduleBlocks.userId, userId);

    const rows = await db
      .select()
      .from(scheduleBlocks)
      .where(condition)
      .orderBy(asc(scheduleBlocks.scheduleDate), asc(scheduleBlocks.startTime));
    return rows.map(mapBlock);
  }

  async replaceScheduleBlocksForDate(
    userId: string,
    scheduleDate: string,
    blocks: Array<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock[]> {
    const db = getDb();
    await db
      .delete(scheduleBlocks)
      .where(
        and(
          eq(scheduleBlocks.userId, userId),
          eq(scheduleBlocks.scheduleDate, scheduleDate)
        )
      );
    if (blocks.length === 0) return [];
    const rows = await db
      .insert(scheduleBlocks)
      .values(
        blocks.map((b) => ({
          id: makeId("blk"),
          userId,
          ...b,
        }))
      )
      .returning();
    return rows
      .map(mapBlock)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  async updateScheduleBlock(
    userId: string,
    id: string,
    patch: Partial<Omit<ScheduleBlock, "id" | "userId" | "createdAt">>
  ): Promise<ScheduleBlock | null> {
    const db = getDb();
    const rows = await db
      .update(scheduleBlocks)
      .set(patch)
      .where(and(eq(scheduleBlocks.userId, userId), eq(scheduleBlocks.id, id)))
      .returning();
    return rows[0] ? mapBlock(rows[0]) : null;
  }

  async listRealignmentLogs(
    userId: string,
    scheduleDate?: string
  ): Promise<RealignmentLog[]> {
    const db = getDb();
    const condition = scheduleDate
      ? and(
          eq(realignmentLogs.userId, userId),
          eq(realignmentLogs.scheduleDate, scheduleDate)
        )
      : eq(realignmentLogs.userId, userId);

    const rows = await db
      .select()
      .from(realignmentLogs)
      .where(condition)
      .orderBy(desc(realignmentLogs.createdAt));
    return rows.map(mapRealignmentLog);
  }

  async createRealignmentLog(
    userId: string,
    input: Omit<RealignmentLog, "id" | "userId" | "createdAt">
  ): Promise<RealignmentLog> {
    const db = getDb();
    const rows = await db
      .insert(realignmentLogs)
      .values({
        id: makeId("realign"),
        userId,
        ...input,
      })
      .returning();
    return mapRealignmentLog(rows[0]);
  }

  async listReminders(userId: string): Promise<Reminder[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(reminders)
      .where(eq(reminders.userId, userId))
      .orderBy(asc(reminders.remindAt));
    return rows.map(mapReminder);
  }

  async replaceRemindersForDate(
    userId: string,
    scheduleDate: string,
    items: Array<Omit<Reminder, "id" | "userId" | "createdAt">>
  ): Promise<Reminder[]> {
    const db = getDb();
    // Clear unread reminders before inserting updated schedule reminders
    await db
      .delete(reminders)
      .where(and(eq(reminders.userId, userId), eq(reminders.isRead, false)));
    void scheduleDate;
    if (items.length > 0) {
      await db.insert(reminders).values(
        items.map((item) => ({
          id: makeId("rem"),
          userId,
          ...item,
          remindAt: new Date(item.remindAt),
        }))
      );
    }
    return this.listReminders(userId);
  }

  async markReminderRead(
    userId: string,
    id: string,
    isRead: boolean
  ): Promise<Reminder | null> {
    const db = getDb();
    const rows = await db
      .update(reminders)
      .set({ isRead })
      .where(and(eq(reminders.userId, userId), eq(reminders.id, id)))
      .returning();
    return rows[0] ? mapReminder(rows[0]) : null;
  }

  async markAllRemindersRead(userId: string): Promise<void> {
    const db = getDb();
    await db
      .update(reminders)
      .set({ isRead: true })
      .where(eq(reminders.userId, userId));
  }

  async listEvaluations(userId: string): Promise<EvaluationResponse[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(evaluationResponses)
      .where(eq(evaluationResponses.userId, userId))
      .orderBy(desc(evaluationResponses.createdAt));
    return rows.map(mapEvaluation);
  }

  async createEvaluation(
    userId: string,
    input: Omit<EvaluationResponse, "id" | "userId" | "createdAt">
  ): Promise<EvaluationResponse> {
    const db = getDb();
    const rows = await db
      .insert(evaluationResponses)
      .values({
        id: makeId("eval"),
        userId,
        ...input,
      })
      .returning();
    return mapEvaluation(rows[0]);
  }
}
