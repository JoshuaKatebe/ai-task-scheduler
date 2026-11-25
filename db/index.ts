import dns from "node:dns";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function configureNeonNetworking() {
  try {
    dns.setDefaultResultOrder("ipv4first");
  } catch {
    // Ignore in edge runtimes where dns module is stubbed
  }

  neonConfig.fetchFunction = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ) => {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await fetch(input, init);
      } catch (err) {
        const causeCode =
          err instanceof Error &&
          err.cause &&
          typeof err.cause === "object" &&
          "code" in err.cause
            ? String((err.cause as { code?: unknown }).code ?? "")
            : "";
        const isConnectError =
          causeCode === "UND_ERR_CONNECT_TIMEOUT" ||
          causeCode === "ECONNRESET" ||
          causeCode === "ETIMEDOUT";
        if (attempt < maxAttempts && isConnectError) {
          continue;
        }
        throw err;
      }
    }
    return fetch(input, init);
  };
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.length > 0);
}

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }
  configureNeonNetworking();
  const sql = neon(url);
  return drizzle(sql, { schema });
}

let _db: ReturnType<typeof createDb> | null = null;

export function getDb() {
  if (!_db) {
    _db = createDb();
  }
  return _db;
}

export type NeonDatabase = ReturnType<typeof createDb>;
