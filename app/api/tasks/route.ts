import { NextResponse } from "next/server";
import { prioritizeTasks } from "@/lib/ai/bedrock";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { createTaskSchema } from "@/lib/types";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    const tasks = await store.listTasks(user.id);
    return NextResponse.json({ tasks });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createTaskSchema.parse(body);

    const store = getDataStore();
    const created = await store.createTask(user.id, {
      title: parsed.title,
      description: parsed.description ?? null,
      category: parsed.category,
      deadline: new Date(parsed.deadline).toISOString(),
      estimatedMinutes: parsed.estimatedMinutes,
      userPriority: parsed.userPriority,
    });

    // Score the new task immediately using Bedrock or local fallback
    const scored = await prioritizeTasks([created]);
    const scoreItem = scored.items[0];
    const updated =
      (scoreItem &&
        (await store.updateTask(user.id, created.id, {
          aiPriorityScore: scoreItem.aiPriorityScore,
          aiRationale: scoreItem.rationale,
          cognitiveLoad: scoreItem.cognitiveLoad,
        }))) ||
      created;

    return NextResponse.json(
      { task: updated, aiProvider: scored.provider },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
