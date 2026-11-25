import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { isDatabaseConfigured } from "@/db";
import { getBetterAuth } from "@/lib/auth";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      status: "ok",
      mode: "local-fallback",
    });
  }
  const handler = toNextJsHandler(getBetterAuth());
  return handler.GET(request);
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Better Auth endpoints are inactive in local fallback mode. Use /api/auth/local/*.",
      },
      { status: 400 }
    );
  }
  const handler = toNextJsHandler(getBetterAuth());
  return handler.POST(request);
}
