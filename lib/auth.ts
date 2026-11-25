import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";

function createBetterAuth() {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Better Auth requires DATABASE_URL to be configured."
    );
  }

  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        regNo: {
          type: "string",
          required: false,
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

let _auth: ReturnType<typeof createBetterAuth> | null = null;

export function getBetterAuth() {
  if (!_auth) {
    _auth = createBetterAuth();
  }
  return _auth;
}
