import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";
import { updatePreferencesSchema } from "@/lib/types";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    const preferences = await store.getPreferences(user.id);
    return NextResponse.json({ preferences });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = updatePreferencesSchema.parse(body);

    const store = getDataStore();
    const current = await store.getPreferences(user.id);
    const nextStart = parsed.dayStartTime ?? current.dayStartTime;
    const nextEnd = parsed.dayEndTime ?? current.dayEndTime;
    if (nextStart >= nextEnd) {
      return NextResponse.json(
        { error: "Day end time must be after day start time." },
        { status: 400 }
      );
    }

    const preferences = await store.updatePreferences(user.id, parsed);
    return NextResponse.json({ preferences });
  } catch (err) {
    return handleApiError(err);
  }
}
