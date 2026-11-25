import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getBedrockModelId, isBedrockConfigured } from "@/lib/ai/bedrock";
import { getCurrentUser } from "@/lib/auth-session";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({
    storageMode: isDatabaseConfigured() ? "neon" : "local-fallback",
    aiMode: isBedrockConfigured() ? "bedrock" : "local-fallback",
    bedrockModelId: getBedrockModelId(),
    user,
  });
}
