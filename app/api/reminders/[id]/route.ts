import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";

const patchReminderSchema = z.object({
  isRead: z.boolean().default(true),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchReminderSchema.parse(body);

    const store = getDataStore();
    const reminder = await store.markReminderRead(user.id, id, parsed.isRead);
    if (!reminder) {
      return NextResponse.json(
        { error: "Reminder not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ reminder });
  } catch (err) {
    return handleApiError(err);
  }
}
