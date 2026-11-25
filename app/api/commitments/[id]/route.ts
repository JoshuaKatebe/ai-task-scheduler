import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { updateCommitmentSchema } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCommitmentSchema.parse(body);

    const store = getDataStore();
    const commitment = await store.updateCommitment(user.id, id, parsed);
    if (!commitment) {
      return NextResponse.json(
        { error: "Commitment not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ commitment });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const store = getDataStore();
    const ok = await store.deleteCommitment(user.id, id);
    if (!ok) {
      return NextResponse.json(
        { error: "Commitment not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
