import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { generateText, Output } from "ai";
import { z } from "zod";
import type {
  CognitiveLoad,
  RealignmentTrigger,
  ScheduleBlock,
  ScheduleDiffItem,
  Task,
  UnscheduledTaskItem,
} from "@/lib/types";

export const DEFAULT_BEDROCK_MODEL_ID =
  "us.anthropic.claude-3-5-sonnet-20241022-v2:0";

export function getBedrockModelId(): string {
  return process.env.BEDROCK_MODEL_ID?.trim() || DEFAULT_BEDROCK_MODEL_ID;
}

export function isBedrockConfigured(): boolean {
  const providerOverride = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (providerOverride === "local" || providerOverride === "local-fallback") {
    return false;
  }
  return Boolean(
    (process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim()) ||
      process.env.AWS_PROFILE?.trim()
  );
}

function createBedrockProvider() {
  const region = process.env.AWS_REGION?.trim() || "us-east-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const sessionToken = process.env.AWS_SESSION_TOKEN?.trim();

  if (accessKeyId && secretAccessKey) {
    // Pass empty apiKey so IAM SigV4 is always used even if a bearer token env var exists.
    return createAmazonBedrock({
      region,
      accessKeyId,
      secretAccessKey,
      ...(sessionToken ? { sessionToken } : {}),
      apiKey: "",
    });
  }

  return createAmazonBedrock({
    region,
    apiKey: "",
  });
}

const PrioritizationItemSchema = z.object({
  taskId: z.string(),
  aiPriorityScore: z.number().min(0).max(100),
  cognitiveLoad: z.enum(["deep", "moderate", "light"]),
  rationale: z.string().min(1).max(240),
});

const PrioritizationResponseSchema = z.object({
  items: z.array(PrioritizationItemSchema),
});

export interface TaskPrioritizationItem {
  taskId: string;
  aiPriorityScore: number;
  cognitiveLoad: CognitiveLoad;
  rationale: string;
}

export interface TaskPrioritizationResult {
  items: TaskPrioritizationItem[];
  provider: "bedrock" | "local-fallback";
  modelId: string;
}

const PRIORITY_WEIGHTS: Record<Task["userPriority"], number> = {
  critical: 34,
  high: 25,
  medium: 15,
  low: 6,
};

const CATEGORY_WEIGHTS: Record<Task["category"], number> = {
  exam: 14,
  assignment: 12,
  academic: 10,
  group_work: 9,
  personal: 4,
};

function scoreTaskLocally(task: Task, nowMs: number): TaskPrioritizationItem {
  const deadlineMs = new Date(task.deadline).getTime();
  const hoursUntilDeadline = (deadlineMs - nowMs) / (1000 * 60 * 60);

  let urgencyPoints = 8;
  let deadlineLabel = "distant deadline";
  if (hoursUntilDeadline <= 0) {
    urgencyPoints = 46;
    deadlineLabel = "overdue deadline";
  } else if (hoursUntilDeadline <= 12) {
    urgencyPoints = 44;
    deadlineLabel = "due within 12 hours";
  } else if (hoursUntilDeadline <= 24) {
    urgencyPoints = 38;
    deadlineLabel = "due within 24 hours";
  } else if (hoursUntilDeadline <= 48) {
    urgencyPoints = 28;
    deadlineLabel = "due within 2 days";
  } else if (hoursUntilDeadline <= 96) {
    urgencyPoints = 18;
    deadlineLabel = "due this week";
  }

  // Slight boost for quick wins under 45 mins or deep study over 60 mins with urgency
  const durationFactor =
    task.estimatedMinutes <= 45
      ? 4
      : task.estimatedMinutes <= 90
        ? 6
        : 3;

  const rawScore =
    PRIORITY_WEIGHTS[task.userPriority] +
    CATEGORY_WEIGHTS[task.category] +
    urgencyPoints +
    durationFactor;

  const aiPriorityScore = Math.max(5, Math.min(99, Math.round(rawScore)));

  let cognitiveLoad: CognitiveLoad = "moderate";
  if (
    task.category === "exam" ||
    (task.category === "academic" && task.estimatedMinutes >= 60) ||
    task.userPriority === "critical"
  ) {
    cognitiveLoad = "deep";
  } else if (task.category === "personal" && task.estimatedMinutes <= 60) {
    cognitiveLoad = "light";
  }

  const rationale = `${task.userPriority.toUpperCase()} priority ${task.category.replace(
    "_",
    " "
  )} (${task.estimatedMinutes} min) with ${deadlineLabel}; best suited for a ${cognitiveLoad} focus block.`;

  return {
    taskId: task.id,
    aiPriorityScore,
    cognitiveLoad,
    rationale,
  };
}

export async function prioritizeTasks(
  tasks: Task[],
  now: Date = new Date()
): Promise<TaskPrioritizationResult> {
  const modelId = getBedrockModelId();
  const activeTasks = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "skipped"
  );

  if (activeTasks.length === 0) {
    return {
      items: [],
      provider: isBedrockConfigured() ? "bedrock" : "local-fallback",
      modelId,
    };
  }

  if (isBedrockConfigured()) {
    try {
      const bedrock = createBedrockProvider();

      const taskSummary = activeTasks.map((t) => ({
        taskId: t.id,
        title: t.title,
        category: t.category,
        deadline: t.deadline,
        estimatedMinutes: t.estimatedMinutes,
        userPriority: t.userPriority,
        status: t.status,
      }));

      const { output } = await generateText({
        model: bedrock(modelId),
        output: Output.object({
          schema: PrioritizationResponseSchema,
        }),
        prompt: [
          "You are an AI academic task prioritization engine for university students.",
          `Current timestamp: ${now.toISOString()}.`,
          "Score each active task from 0 to 100 based on deadline urgency, user priority, academic impact (exam/assignment/academic/group_work/personal), and duration fit.",
          "Classify cognitiveLoad as 'deep', 'moderate', or 'light'.",
          "Write a concise 1-sentence rationale (under 180 chars) without emojis explaining why the task received that score.",
          "Return an entry for EVERY taskId in the input list.",
          `Tasks JSON: ${JSON.stringify(taskSummary)}`,
        ].join("\n"),
      });

      if (output?.items?.length) {
        const resultMap = new Map(output.items.map((item) => [item.taskId, item]));
        const nowMs = now.getTime();
        const merged = activeTasks.map(
          (t) => resultMap.get(t.id) ?? scoreTaskLocally(t, nowMs)
        );
        return {
          items: merged,
          provider: "bedrock",
          modelId,
        };
      }
    } catch (error) {
      console.warn(
        "Bedrock prioritization failed, falling back to local heuristic:",
        error instanceof Error ? error.message : error
      );
    }
  }

  const nowMs = now.getTime();
  return {
    items: activeTasks.map((t) => scoreTaskLocally(t, nowMs)),
    provider: "local-fallback",
    modelId,
  };
}

const ExplanationSchema = z.object({
  summary: z.string().min(1).max(320),
});

export async function generateScheduleExplanation(params: {
  mode: "generate" | "realign";
  scheduleDate: string;
  triggerEvent?: RealignmentTrigger;
  blocks: Array<Pick<ScheduleBlock, "title" | "startTime" | "endTime" | "blockType" | "status">>;
  unscheduledTasks: UnscheduledTaskItem[];
  diff?: ScheduleDiffItem[];
}): Promise<{ summary: string; provider: "bedrock" | "local-fallback" }> {
  const taskBlocks = params.blocks.filter((b) => b.blockType === "task");
  const modelId = getBedrockModelId();

  if (isBedrockConfigured()) {
    try {
      const bedrock = createBedrockProvider();

      const { output } = await generateText({
        model: bedrock(modelId),
        output: Output.object({ schema: ExplanationSchema }),
        prompt: [
          "You are an AI student routine coach summarizing a daily schedule or adaptive realignment.",
          `Action: ${params.mode}. Date: ${params.scheduleDate}.`,
          params.triggerEvent
            ? `Realignment Trigger: ${params.triggerEvent}.`
            : "",
          `Scheduled task blocks: ${JSON.stringify(
            taskBlocks.map((b) => ({
              title: b.title,
              time: `${b.startTime}-${b.endTime}`,
              status: b.status,
            }))
          )}`,
          `Unscheduled tasks remaining: ${params.unscheduledTasks.length}`,
          params.diff?.length
            ? `Changes: ${JSON.stringify(params.diff)}`
            : "",
          "Write a clear 1-2 sentence summary (no emojis) highlighting top priorities, fixed-commitment alignment, and any deadline risks.",
        ]
          .filter(Boolean)
          .join("\n"),
      });

      if (output?.summary) {
        return { summary: output.summary, provider: "bedrock" };
      }
    } catch (error) {
      console.warn(
        "Bedrock explanation failed, using local summary:",
        error instanceof Error ? error.message : error
      );
    }
  }

  if (params.mode === "generate") {
    const riskCount = params.unscheduledTasks.filter((u) => u.deadlineRisk).length;
    const firstBlock = taskBlocks[0];
    const base =
      taskBlocks.length > 0
        ? `Aligned ${taskBlocks.length} prioritized focus block${
            taskBlocks.length === 1 ? "" : "s"
          } for ${params.scheduleDate}, starting with "${firstBlock.title}" (${firstBlock.startTime}-${firstBlock.endTime}).`
        : `No open focus blocks remained on ${params.scheduleDate} around fixed commitments.`;
    const riskNote =
      riskCount > 0
        ? ` Warning: ${riskCount} task${riskCount === 1 ? "" : "s"} with approaching deadlines could not fit today.`
        : params.unscheduledTasks.length > 0
          ? ` ${params.unscheduledTasks.length} lower-urgency task(s) deferred to upcoming days.`
          : " All active tasks fit comfortably within today's available time.";
    return { summary: `${base}${riskNote}`, provider: "local-fallback" };
  }

  const movedCount =
    params.diff?.filter((d) => d.type === "moved").length ?? 0;
  const deferredCount =
    params.diff?.filter((d) => d.type === "deferred").length ?? 0;
  const triggerLabel = (params.triggerEvent ?? "manual_replan").replace(
    "_",
    " "
  );
  return {
    summary: `Realigned remaining blocks after ${triggerLabel}: ${taskBlocks.length} active focus block(s) scheduled, ${movedCount} shifted, and ${deferredCount} deferred while keeping fixed commitments locked.`,
    provider: "local-fallback",
  };
}
