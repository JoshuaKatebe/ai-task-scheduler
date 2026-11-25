import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { createEvaluationSchema } from "@/lib/types";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    const evaluations = await store.listEvaluations(user.id);
    return NextResponse.json({ evaluations });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createEvaluationSchema.parse(body);

    const store = getDataStore();
    const evaluation = await store.createEvaluation(user.id, {
      scheduleAccuracyScore: parsed.scheduleAccuracyScore,
      usabilityScore: parsed.usabilityScore,
      realignmentHelpfulness: parsed.realignmentHelpfulness,
      notes: parsed.notes ?? null,
    });
    return NextResponse.json({ evaluation }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
