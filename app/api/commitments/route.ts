import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { createCommitmentSchema } from "@/lib/types";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    const commitments = await store.listCommitments(user.id);
    return NextResponse.json({ commitments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createCommitmentSchema.parse(body);

    const store = getDataStore();
    const commitment = await store.createCommitment(user.id, {
      title: parsed.title,
      category: parsed.category,
      isRecurring: parsed.isRecurring,
      dayOfWeek: parsed.isRecurring ? (parsed.dayOfWeek ?? 1) : null,
      specificDate: parsed.isRecurring ? null : (parsed.specificDate ?? null),
      startTime: parsed.startTime,
      endTime: parsed.endTime,
    });
    return NextResponse.json({ commitment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
