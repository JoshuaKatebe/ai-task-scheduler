import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const LOCAL_SESSION_COOKIE = "ats_local_session";

export function proxy(request: NextRequest) {
  const hasNeonCookie = Boolean(getSessionCookie(request));
  const hasLocalCookie = Boolean(
    request.cookies.get(LOCAL_SESSION_COOKIE)?.value
  );

  if (!hasNeonCookie && !hasLocalCookie) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/tasks/:path*",
    "/availability/:path*",
    "/analytics/:path*",
  ],
};
