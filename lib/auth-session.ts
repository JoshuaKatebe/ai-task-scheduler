import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { isDatabaseConfigured } from "@/db";
import { getBetterAuth } from "@/lib/auth";
import {
  DEMO_USER_EMAIL,
  hashPassword,
  verifyPassword,
} from "@/lib/data/seed-data";
import { getDataStore } from "@/lib/data/store";
import type { UserRecord } from "@/lib/types";

export const LOCAL_SESSION_COOKIE = "ats_local_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSigningSecret(): string {
  return (
    process.env.BETTER_AUTH_SECRET?.trim() ||
    "ai-task-scheduler-local-fallback-secret"
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createLocalSessionToken(userId: string): string {
  const payload = {
    userId,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyLocalSessionToken(token: string): string | null {
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;
  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as { userId?: string; exp?: number };
    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.userId;
  } catch {
    return null;
  }
}

export function sanitizeUser(
  record: UserRecord
): Omit<UserRecord, "passwordHash"> {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    regNo: record.regNo ?? null,
    createdAt: record.createdAt,
  };
}

export async function getCurrentUser(): Promise<Omit<
  UserRecord,
  "passwordHash"
> | null> {
  const store = getDataStore();

  if (isDatabaseConfigured()) {
    try {
      const auth = getBetterAuth();
      const session = await auth.api.getSession({
        headers: await headers(),
      });
      if (!session?.user) return null;
      await store.ensureUserDefaults(session.user.id);
      return {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        regNo:
          "regNo" in session.user && typeof session.user.regNo === "string"
            ? session.user.regNo
            : null,
        createdAt:
          session.user.createdAt instanceof Date
            ? session.user.createdAt.toISOString()
            : String(session.user.createdAt),
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const userId = verifyLocalSessionToken(rawToken);
  if (!userId) return null;

  const user = await store.findUserById(userId);
  if (!user) return null;
  await store.ensureUserDefaults(user.id);
  return sanitizeUser(user);
}

export async function requireUser(): Promise<
  Omit<UserRecord, "passwordHash">
> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function signInLocal(
  email: string,
  password: string
): Promise<{ user: Omit<UserRecord, "passwordHash">; token: string } | null> {
  const store = getDataStore();
  const existing = await store.findUserByEmail(email);
  if (!existing || !existing.passwordHash) return null;
  if (!verifyPassword(password, existing.passwordHash)) return null;
  return {
    user: sanitizeUser(existing),
    token: createLocalSessionToken(existing.id),
  };
}

export async function signUpLocal(input: {
  name: string;
  email: string;
  password: string;
  regNo?: string | null;
}): Promise<{ user: Omit<UserRecord, "passwordHash">; token: string }> {
  const store = getDataStore();
  const existing = await store.findUserByEmail(input.email);
  if (existing) {
    throw new Error("An account with this email already exists");
  }
  const created = await store.createLocalUser({
    name: input.name,
    email: input.email,
    passwordHash: hashPassword(input.password),
    regNo: input.regNo ?? null,
  });
  return {
    user: sanitizeUser(created),
    token: createLocalSessionToken(created.id),
  };
}

export async function signInDemoLocal(): Promise<{
  user: Omit<UserRecord, "passwordHash">;
  token: string;
}> {
  const store = getDataStore();
  const demoUser = await store.findUserByEmail(DEMO_USER_EMAIL);
  if (!demoUser) {
    throw new Error("Demo user record not found in local store");
  }
  await store.ensureUserDefaults(demoUser.id);
  return {
    user: sanitizeUser(demoUser),
    token: createLocalSessionToken(demoUser.id),
  };
}

export const LOCAL_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
  secure: process.env.NODE_ENV === "production",
};
