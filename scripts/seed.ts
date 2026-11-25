import { hashPassword } from "better-auth/crypto";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  account,
  evaluationResponses,
  fixedCommitments,
  realignmentLogs,
  reminders,
  scheduleBlocks,
  tasks,
  user,
  userPreferences,
} from "@/db/schema";
import {
  createInitialSeedData,
  DEMO_USER_PASSWORD,
} from "@/lib/data/seed-data";

async function main() {
  if (!isDatabaseConfigured()) {
    console.error(
      "DATABASE_URL is not set. Configure .env.local before running db:seed."
    );
    process.exit(1);
  }

  const db = getDb();
  const seed = createInitialSeedData();
  const seedUser = seed.users[0];

  await db
    .insert(user)
    .values({
      id: seedUser.id,
      name: seedUser.name,
      email: seedUser.email,
      emailVerified: true,
      regNo: seedUser.regNo ?? null,
    })
    .onConflictDoNothing();

  const hashedPassword = await hashPassword(DEMO_USER_PASSWORD);
  await db
    .insert(account)
    .values({
      id: `acc_${seedUser.id}`,
      accountId: seedUser.id,
      providerId: "credential",
      userId: seedUser.id,
      password: hashedPassword,
    })
    .onConflictDoNothing();

  for (const pref of seed.preferences) {
    await db
      .insert(userPreferences)
      .values({
        id: pref.id,
        userId: pref.userId,
        dayStartTime: pref.dayStartTime,
        dayEndTime: pref.dayEndTime,
        defaultBreakMinutes: pref.defaultBreakMinutes,
        maxFocusBlockMinutes: pref.maxFocusBlockMinutes,
        timezone: pref.timezone,
      })
      .onConflictDoNothing();
  }

  for (const task of seed.tasks) {
    await db
      .insert(tasks)
      .values({
        id: task.id,
        userId: task.userId,
        title: task.title,
        description: task.description,
        category: task.category,
        deadline: new Date(task.deadline),
        estimatedMinutes: task.estimatedMinutes,
        actualMinutes: task.actualMinutes,
        userPriority: task.userPriority,
        aiPriorityScore: task.aiPriorityScore,
        aiRationale: task.aiRationale,
        cognitiveLoad: task.cognitiveLoad,
        status: task.status,
      })
      .onConflictDoNothing();
  }

  for (const item of seed.fixedCommitments) {
    await db
      .insert(fixedCommitments)
      .values({
        id: item.id,
        userId: item.userId,
        title: item.title,
        category: item.category,
        isRecurring: item.isRecurring,
        dayOfWeek: item.dayOfWeek,
        specificDate: item.specificDate,
        startTime: item.startTime,
        endTime: item.endTime,
      })
      .onConflictDoNothing();
  }

  for (const block of seed.scheduleBlocks) {
    await db
      .insert(scheduleBlocks)
      .values({
        id: block.id,
        userId: block.userId,
        taskId: block.taskId,
        fixedCommitmentId: block.fixedCommitmentId,
        title: block.title,
        category: block.category,
        priority: block.priority,
        aiPriorityScore: block.aiPriorityScore,
        aiRationale: block.aiRationale,
        scheduleDate: block.scheduleDate,
        startTime: block.startTime,
        endTime: block.endTime,
        blockType: block.blockType,
        status: block.status,
        aiNotes: block.aiNotes,
        scheduleVersion: block.scheduleVersion,
      })
      .onConflictDoNothing();
  }

  for (const log of seed.realignmentLogs) {
    await db
      .insert(realignmentLogs)
      .values({
        id: log.id,
        userId: log.userId,
        scheduleDate: log.scheduleDate,
        triggerEvent: log.triggerEvent,
        triggerTaskId: log.triggerTaskId,
        aiSummary: log.aiSummary,
        changesJson: log.changesJson,
      })
      .onConflictDoNothing();
  }

  for (const rem of seed.reminders) {
    await db
      .insert(reminders)
      .values({
        id: rem.id,
        userId: rem.userId,
        taskId: rem.taskId,
        scheduleBlockId: rem.scheduleBlockId,
        title: rem.title,
        remindAt: new Date(rem.remindAt),
        type: rem.type,
        message: rem.message,
        isRead: rem.isRead,
      })
      .onConflictDoNothing();
  }

  for (const ev of seed.evaluationResponses) {
    await db
      .insert(evaluationResponses)
      .values({
        id: ev.id,
        userId: ev.userId,
        scheduleAccuracyScore: ev.scheduleAccuracyScore,
        usabilityScore: ev.usabilityScore,
        realignmentHelpfulness: ev.realignmentHelpfulness,
        notes: ev.notes,
      })
      .onConflictDoNothing();
  }

  console.log("Seeded NeonDB successfully for Gift Nachela (gift@student.edu).");
}

main().catch((err) => {
  console.error("Failed to seed NeonDB:", err);
  process.exit(1);
});
