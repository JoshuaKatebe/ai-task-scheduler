import crypto from "node:crypto";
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

export const DEMO_USER_ID = "user_gift_nachela";
export const DEMO_USER_EMAIL = "gift@student.edu";
export const DEMO_USER_PASSWORD = "student-demo-password";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function formatDateYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function isoAtHour(base: Date, daysOffset: number, hour: number): string {
  const d = addDays(base, daysOffset);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export interface LocalDatabaseSnapshot {
  users: UserRecord[];
  preferences: UserPreferences[];
  tasks: Task[];
  fixedCommitments: FixedCommitment[];
  scheduleBlocks: ScheduleBlock[];
  realignmentLogs: RealignmentLog[];
  reminders: Reminder[];
  evaluationResponses: EvaluationResponse[];
}

export function createInitialSeedData(
  referenceDate: Date = new Date()
): LocalDatabaseSnapshot {
  const nowIso = referenceDate.toISOString();
  const todayStr = formatDateYYYYMMDD(referenceDate);
  const yesterdayStr = formatDateYYYYMMDD(addDays(referenceDate, -1));
  const twoDaysAgoStr = formatDateYYYYMMDD(addDays(referenceDate, -2));
  const threeDaysAgoStr = formatDateYYYYMMDD(addDays(referenceDate, -3));
  const todayDow = referenceDate.getDay();

  const demoUser: UserRecord = {
    id: DEMO_USER_ID,
    name: "Gift Nachela",
    email: DEMO_USER_EMAIL,
    passwordHash: hashPassword(DEMO_USER_PASSWORD),
    regNo: "23211055033",
    createdAt: nowIso,
  };

  const preferences: UserPreferences = {
    id: "pref_demo_1",
    userId: DEMO_USER_ID,
    dayStartTime: "07:30",
    dayEndTime: "22:00",
    defaultBreakMinutes: 15,
    maxFocusBlockMinutes: 90,
    timezone: "Africa/Lusaka",
    updatedAt: nowIso,
  };

  const tasks: Task[] = [
    {
      id: "task_1",
      userId: DEMO_USER_ID,
      title: "Final Project Chapter 3 Methodology Draft",
      description:
        "Complete architecture diagram notes, algorithm flow, and constraint formulation.",
      category: "academic",
      deadline: isoAtHour(referenceDate, 0, 21),
      estimatedMinutes: 90,
      actualMinutes: null,
      userPriority: "critical",
      aiPriorityScore: 95,
      aiRationale:
        "Critical user priority with deadline tonight at 21:00; demands deep focus early in free windows.",
      cognitiveLoad: "deep",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_2",
      userId: DEMO_USER_ID,
      title: "Machine Learning Quiz Revision (Trees & Boosting)",
      description:
        "Review gradient boosting derivation and practice 12 past questions.",
      category: "exam",
      deadline: isoAtHour(referenceDate, 1, 10),
      estimatedMinutes: 75,
      actualMinutes: null,
      userPriority: "high",
      aiPriorityScore: 88,
      aiRationale:
        "Exam preparation due tomorrow morning; high score urgency and 75-minute uninterrupted study fit.",
      cognitiveLoad: "deep",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_3",
      userId: DEMO_USER_ID,
      title: "Database Systems BCNF Normalization Lab",
      description:
        "Finish SQL DDL queries and dependency closure proofs for Lab 5.",
      category: "assignment",
      deadline: isoAtHour(referenceDate, 1, 17),
      estimatedMinutes: 60,
      actualMinutes: null,
      userPriority: "high",
      aiPriorityScore: 81,
      aiRationale:
        "Graded assignment due tomorrow afternoon; fits neatly in a single 60-minute afternoon block.",
      cognitiveLoad: "moderate",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_4",
      userId: DEMO_USER_ID,
      title: "Group Capstone Slide Deck Polish",
      description:
        "Merge teammate benchmarks and standardize timeline visual layout.",
      category: "group_work",
      deadline: isoAtHour(referenceDate, 2, 14),
      estimatedMinutes: 45,
      actualMinutes: null,
      userPriority: "medium",
      aiPriorityScore: 67,
      aiRationale:
        "Collaborative deliverable with 2-day buffer; moderate priority suitable after core study tasks.",
      cognitiveLoad: "moderate",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_5",
      userId: DEMO_USER_ID,
      title: "Distributed Systems Reading Notes (Ch. 7)",
      description: "Summarize consensus trade-offs and Raft leader election.",
      category: "academic",
      deadline: isoAtHour(referenceDate, 3, 18),
      estimatedMinutes: 50,
      actualMinutes: null,
      userPriority: "medium",
      aiPriorityScore: 54,
      aiRationale:
        "Reading task with 3-day horizon; scheduled flexibly when deeper work is covered.",
      cognitiveLoad: "moderate",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_6",
      userId: DEMO_USER_ID,
      title: "Weekly Groceries & Meal Prep",
      description: "Restock fresh produce, coffee, and lunch boxes for the week.",
      category: "personal",
      deadline: isoAtHour(referenceDate, 2, 20),
      estimatedMinutes: 45,
      actualMinutes: null,
      userPriority: "low",
      aiPriorityScore: 42,
      aiRationale:
        "Low-load personal errand best placed in late afternoon or evening slot.",
      cognitiveLoad: "light",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_7",
      userId: DEMO_USER_ID,
      title: "Evening Conditioning & Stretch",
      description: "35-minute light run and mobility recovery.",
      category: "personal",
      deadline: isoAtHour(referenceDate, 1, 21),
      estimatedMinutes: 35,
      actualMinutes: null,
      userPriority: "low",
      aiPriorityScore: 38,
      aiRationale:
        "Wellness routine with light cognitive demand; fits end-of-day transition.",
      cognitiveLoad: "light",
      status: "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_8",
      userId: DEMO_USER_ID,
      title: "Operating Systems Lab 4 Submission",
      description: "Completed deadlock simulation test suite and uploaded PDF.",
      category: "assignment",
      deadline: isoAtHour(referenceDate, -1, 18),
      estimatedMinutes: 60,
      actualMinutes: 55,
      userPriority: "high",
      aiPriorityScore: 86,
      aiRationale: "Completed ahead of deadline.",
      cognitiveLoad: "deep",
      status: "completed",
      createdAt: isoAtHour(referenceDate, -2, 9),
      updatedAt: isoAtHour(referenceDate, -1, 16),
    },
    {
      id: "task_9",
      userId: DEMO_USER_ID,
      title: "Literature Review Synthesis Notes",
      description:
        "Summarized SelfPlanner (2011), PTIME (2011), and Gulwade et al. (2026).",
      category: "academic",
      deadline: isoAtHour(referenceDate, -2, 20),
      estimatedMinutes: 90,
      actualMinutes: 85,
      userPriority: "high",
      aiPriorityScore: 84,
      aiRationale: "Completed during focused morning block.",
      cognitiveLoad: "deep",
      status: "completed",
      createdAt: isoAtHour(referenceDate, -3, 10),
      updatedAt: isoAtHour(referenceDate, -2, 12),
    },
  ];

  // Ensure today always has clear lecture/routine anchors plus weekly commitments
  const fixedCommitments: FixedCommitment[] = [
    {
      id: "fix_1",
      userId: DEMO_USER_ID,
      title: "CS410 Artificial Intelligence Lecture",
      category: "lecture",
      isRecurring: true,
      dayOfWeek: todayDow,
      specificDate: null,
      startTime: "09:00",
      endTime: "10:30",
      createdAt: nowIso,
    },
    {
      id: "fix_2",
      userId: DEMO_USER_ID,
      title: "Midday Lunch & Campus Transit",
      category: "personal",
      isRecurring: true,
      dayOfWeek: todayDow,
      specificDate: null,
      startTime: "12:30",
      endTime: "13:30",
      createdAt: nowIso,
    },
    {
      id: "fix_3",
      userId: DEMO_USER_ID,
      title: "Software Engineering Systems Lab",
      category: "lab",
      isRecurring: true,
      dayOfWeek: todayDow,
      specificDate: null,
      startTime: "14:30",
      endTime: "16:00",
      createdAt: nowIso,
    },
    {
      id: "fix_4",
      userId: DEMO_USER_ID,
      title: "Database Design Seminar",
      category: "lecture",
      isRecurring: true,
      dayOfWeek: (todayDow + 1) % 7,
      specificDate: null,
      startTime: "10:00",
      endTime: "11:30",
      createdAt: nowIso,
    },
    {
      id: "fix_5",
      userId: DEMO_USER_ID,
      title: "IEEE Student Branch Sync",
      category: "club",
      isRecurring: true,
      dayOfWeek: (todayDow + 2) % 7,
      specificDate: null,
      startTime: "16:30",
      endTime: "17:30",
      createdAt: nowIso,
    },
    {
      id: "fix_6",
      userId: DEMO_USER_ID,
      title: "Sunday Church Fellowship",
      category: "church",
      isRecurring: true,
      dayOfWeek: 0,
      specificDate: null,
      startTime: "08:30",
      endTime: "11:30",
      createdAt: nowIso,
    },
  ];

  // Historical completed blocks for analytics richness
  const scheduleBlocks: ScheduleBlock[] = [
    {
      id: "blk_hist_1",
      userId: DEMO_USER_ID,
      taskId: "task_9",
      fixedCommitmentId: null,
      title: "Literature Review Synthesis Notes",
      category: "academic",
      priority: "high",
      aiPriorityScore: 84,
      aiRationale: "Deep morning work before lectures.",
      scheduleDate: threeDaysAgoStr,
      startTime: "08:00",
      endTime: "09:30",
      blockType: "task",
      status: "completed",
      aiNotes: null,
      scheduleVersion: 1,
      createdAt: isoAtHour(referenceDate, -3, 7),
    },
    {
      id: "blk_hist_2",
      userId: DEMO_USER_ID,
      taskId: null,
      fixedCommitmentId: null,
      title: "Algorithms Problem Set #3",
      category: "assignment",
      priority: "high",
      aiPriorityScore: 82,
      aiRationale: "Afternoon practice block.",
      scheduleDate: twoDaysAgoStr,
      startTime: "14:00",
      endTime: "15:30",
      blockType: "task",
      status: "completed",
      aiNotes: null,
      scheduleVersion: 1,
      createdAt: isoAtHour(referenceDate, -2, 8),
    },
    {
      id: "blk_hist_3",
      userId: DEMO_USER_ID,
      taskId: "task_8",
      fixedCommitmentId: null,
      title: "Operating Systems Lab 4 Submission",
      category: "assignment",
      priority: "high",
      aiPriorityScore: 86,
      aiRationale: "Scheduled ahead of 18:00 submission cutoff.",
      scheduleDate: yesterdayStr,
      startTime: "10:30",
      endTime: "11:30",
      blockType: "task",
      status: "completed",
      aiNotes: null,
      scheduleVersion: 1,
      createdAt: isoAtHour(referenceDate, -1, 7),
    },
    {
      id: "blk_hist_4",
      userId: DEMO_USER_ID,
      taskId: null,
      fixedCommitmentId: null,
      title: "Group Sprint Review Notes",
      category: "group_work",
      priority: "medium",
      aiPriorityScore: 63,
      aiRationale: "Late afternoon slot.",
      scheduleDate: yesterdayStr,
      startTime: "16:15",
      endTime: "17:00",
      blockType: "task",
      status: "completed",
      aiNotes: null,
      scheduleVersion: 1,
      createdAt: isoAtHour(referenceDate, -1, 7),
    },
  ];

  const realignmentLogs: RealignmentLog[] = [
    {
      id: "realign_hist_1",
      userId: DEMO_USER_ID,
      scheduleDate: yesterdayStr,
      triggerEvent: "completed_early",
      triggerTaskId: "task_8",
      aiSummary:
        "Operating Systems Lab 4 finished 15 minutes early, pulling Group Sprint Review Notes earlier and freeing buffer time.",
      changesJson: [
        {
          type: "completed",
          taskId: "task_8",
          title: "Operating Systems Lab 4 Submission",
          fromTime: "10:30-11:30",
          reason: "Completed ahead of schedule",
        },
        {
          type: "moved",
          taskId: null,
          title: "Group Sprint Review Notes",
          fromTime: "16:30-17:15",
          toTime: "16:15-17:00",
          reason: "Shifted earlier after freed buffer",
        },
      ],
      createdAt: isoAtHour(referenceDate, -1, 11),
    },
    {
      id: "realign_hist_2",
      userId: DEMO_USER_ID,
      scheduleDate: twoDaysAgoStr,
      triggerEvent: "task_delayed",
      triggerTaskId: null,
      aiSummary:
        "Morning transit delay shifted Algorithms Problem Set #3 to the open 14:00 afternoon window without violating lecture hours.",
      changesJson: [
        {
          type: "moved",
          taskId: null,
          title: "Algorithms Problem Set #3",
          fromTime: "11:00-12:30",
          toTime: "14:00-15:30",
          reason: "Rescheduled around midday lecture conflict",
        },
      ],
      createdAt: isoAtHour(referenceDate, -2, 11),
    },
  ];

  const reminders: Reminder[] = [
    {
      id: "rem_seed_1",
      userId: DEMO_USER_ID,
      taskId: "task_1",
      scheduleBlockId: null,
      title: "Deadline Approaching: Final Project Chapter 3 Methodology Draft",
      remindAt: isoAtHour(referenceDate, 0, 19),
      type: "deadline_approaching",
      message:
        "Due tonight at 21:00. Click Generate AI Schedule on Today's Schedule to lock in focus time.",
      isRead: false,
      createdAt: nowIso,
    },
    {
      id: "rem_seed_2",
      userId: DEMO_USER_ID,
      taskId: "task_2",
      scheduleBlockId: null,
      title: "Exam Prep Reminder: Machine Learning Quiz Revision",
      remindAt: isoAtHour(referenceDate, 0, 18),
      type: "deadline_approaching",
      message:
        "Quiz starts tomorrow at 10:00. Recommended 75-minute revision window today.",
      isRead: false,
      createdAt: nowIso,
    },
  ];

  const evaluationResponses: EvaluationResponse[] = [
    {
      id: "eval_seed_1",
      userId: DEMO_USER_ID,
      scheduleAccuracyScore: 5,
      usabilityScore: 4,
      realignmentHelpfulness: 5,
      notes:
        "Baseline 0th-review pilot check: adaptive realignment preserved lecture hours when tasks slipped.",
      createdAt: isoAtHour(referenceDate, -1, 19),
    },
  ];

  // Keep todayStr referenced cleanly so initial state matches current date context
  void todayStr;

  return {
    users: [demoUser],
    preferences: [preferences],
    tasks,
    fixedCommitments,
    scheduleBlocks,
    realignmentLogs,
    reminders,
    evaluationResponses,
  };
}
