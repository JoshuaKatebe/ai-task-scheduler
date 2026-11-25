import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import {
  LOCAL_COOKIE_OPTIONS,
  LOCAL_SESSION_COOKIE,
  signInLocal,
} from "@/lib/auth-session";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  if (isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Use /api/auth/sign-in/email when NeonDB is active." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password format." },
        { status: 400 }
      );
    }

    const result = await signInLocal(parsed.data.email, parsed.data.password);
    if (!result) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ user: result.user });
    response.cookies.set(
      LOCAL_SESSION_COOKIE,
      result.token,
      LOCAL_COOKIE_OPTIONS
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process sign-in request." },
      { status: 500 }
    );
  }
}
