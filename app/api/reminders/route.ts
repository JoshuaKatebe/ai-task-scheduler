import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireUser } from "@/lib/auth-session";
import { getDataStore } from "@/lib/data/store";

export async function GET() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    const reminders = await store.listReminders(user.id);
    const unreadCount = reminders.filter((r) => !r.isRead).length;
    return NextResponse.json({ reminders, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH() {
  try {
    const user = await requireUser();
    const store = getDataStore();
    await store.markAllRemindersRead(user.id);
    const reminders = await store.listReminders(user.id);
    return NextResponse.json({ reminders, unreadCount: 0 });
  } catch (err) {
    return handleApiError(err);
  }
}
