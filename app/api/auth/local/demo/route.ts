import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import {
  LOCAL_COOKIE_OPTIONS,
  LOCAL_SESSION_COOKIE,
  signInDemoLocal,
} from "@/lib/auth-session";

export async function POST() {
  if (isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo shortcut is available in local fallback mode only." },
      { status: 400 }
    );
  }

  try {
    const result = await signInDemoLocal();
    const response = NextResponse.json({ user: result.user });
    response.cookies.set(
      LOCAL_SESSION_COOKIE,
      result.token,
      LOCAL_COOKIE_OPTIONS
    );
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Demo login failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
