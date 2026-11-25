import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { ScheduleDiffItem } from "@/lib/types";

// Better Auth required tables
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  regNo: text("reg_no"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Application tables
export const userPreferences = pgTable("user_preferences", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  dayStartTime: text("day_start_time").notNull().default("07:00"),
  dayEndTime: text("day_end_time").notNull().default("22:00"),
  defaultBreakMinutes: integer("default_break_minutes").notNull().default(15),
  maxFocusBlockMinutes: integer("max_focus_block_minutes").notNull().default(90),
  timezone: text("timezone").notNull().default("Africa/Lusaka"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull().default("academic"),
  deadline: timestamp("deadline").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull(),
  actualMinutes: integer("actual_minutes"),
  userPriority: text("user_priority").notNull().default("medium"),
  aiPriorityScore: real("ai_priority_score"),
  aiRationale: text("ai_rationale"),
  cognitiveLoad: text("cognitive_load"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const fixedCommitments = pgTable("fixed_commitments", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull().default("lecture"),
  isRecurring: boolean("is_recurring").notNull().default(true),
  dayOfWeek: integer("day_of_week"),
  specificDate: text("specific_date"),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const scheduleBlocks = pgTable("schedule_blocks", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  taskId: text("task_id").references(() => tasks.id, { onDelete: "set null" }),
  fixedCommitmentId: text("fixed_commitment_id").references(
    () => fixedCommitments.id,
    { onDelete: "set null" }
  ),
  title: text("title").notNull(),
  category: text("category").notNull().default("academic"),
  priority: text("priority"),
  aiPriorityScore: real("ai_priority_score"),
  aiRationale: text("ai_rationale"),
  scheduleDate: text("schedule_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  blockType: text("block_type").notNull(),
  status: text("status").notNull().default("planned"),
  aiNotes: text("ai_notes"),
  scheduleVersion: integer("schedule_version").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const realignmentLogs = pgTable("realignment_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  scheduleDate: text("schedule_date").notNull(),
  triggerEvent: text("trigger_event").notNull(),
  triggerTaskId: text("trigger_task_id"),
  aiSummary: text("ai_summary").notNull(),
  changesJson: jsonb("changes_json").$type<ScheduleDiffItem[]>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reminders = pgTable("reminders", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  taskId: text("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  scheduleBlockId: text("schedule_block_id").references(
    () => scheduleBlocks.id,
    { onDelete: "cascade" }
  ),
  title: text("title").notNull(),
  remindAt: timestamp("remind_at").notNull(),
  type: text("type").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const evaluationResponses = pgTable("evaluation_responses", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  scheduleAccuracyScore: integer("schedule_accuracy_score").notNull(),
  usabilityScore: integer("usability_score").notNull(),
  realignmentHelpfulness: integer("realignment_helpfulness").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
