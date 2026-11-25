"use client";

import { createAuthClient } from "better-auth/react";

export const betterAuthClient = createAuthClient();

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

export async function signInWithEmail(params: {
  storageMode: "neon" | "local-fallback";
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (params.storageMode === "neon") {
    const res = await betterAuthClient.signIn.email({
      email: params.email,
      password: params.password,
    });
    if (res.error) {
      return { ok: false, error: res.error.message || "Sign in failed." };
    }
    return { ok: true };
  }

  const response = await fetch("/api/auth/local/sign-in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: params.email, password: params.password }),
  });
  const data = (await response.json()) as { error?: string };
  if (!response.ok) {
    return { ok: false, error: data.error || "Sign in failed." };
  }
  return { ok: true };
}

export async function signUpWithEmail(params: {
  storageMode: "neon" | "local-fallback";
  name: string;
  email: string;
  password: string;
  regNo?: string;
}): Promise<AuthActionResult> {
  if (params.storageMode === "neon") {
    const res = await betterAuthClient.signUp.email({
      name: params.name,
      email: params.email,
      password: params.password,
    });
    if (res.error) {
      return { ok: false, error: res.error.message || "Registration failed." };
    }
    return { ok: true };
  }

  const response = await fetch("/api/auth/local/sign-up", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: params.name,
      email: params.email,
      password: params.password,
      regNo: params.regNo || null,
    }),
  });
  const data = (await response.json()) as { error?: string };
  if (!response.ok) {
    return { ok: false, error: data.error || "Registration failed." };
  }
  return { ok: true };
}

export async function signInDemoStudent(): Promise<AuthActionResult> {
  const response = await fetch("/api/auth/local/demo", {
    method: "POST",
  });
  const data = (await response.json()) as { error?: string };
  if (!response.ok) {
    return { ok: false, error: data.error || "Demo sign-in failed." };
  }
  return { ok: true };
}

export async function signOutActiveUser(
  storageMode: "neon" | "local-fallback"
): Promise<void> {
  if (storageMode === "neon") {
    await betterAuthClient.signOut();
    return;
  }
  await fetch("/api/auth/local/sign-out", { method: "POST" });
}
