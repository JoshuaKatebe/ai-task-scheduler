import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import {
  LOCAL_COOKIE_OPTIONS,
  LOCAL_SESSION_COOKIE,
  signUpLocal,
} from "@/lib/auth-session";

const signUpSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  regNo: z.string().trim().max(40).nullable().optional(),
});

export async function POST(request: Request) {
  if (isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Use /api/auth/sign-up/email when NeonDB is active." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sign-up input." },
        { status: 400 }
      );
    }

    const result = await signUpLocal(parsed.data);
    const response = NextResponse.json({ user: result.user }, { status: 201 });
    response.cookies.set(
      LOCAL_SESSION_COOKIE,
      result.token,
      LOCAL_COOKIE_OPTIONS
    );
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to create account.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
