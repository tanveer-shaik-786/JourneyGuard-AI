import { NextResponse } from "next/server";
import { getGeminiConfig } from "@/lib/gemini";
import type { HealthStatus } from "@/types/ai";

export async function GET() {
  const config = getGeminiConfig();

  const payload: HealthStatus = {
    status: config.isConfigured ? "ok" : "degraded",
    geminiConfigured: config.isConfigured,
    model: config.model,
    batchSize: config.batchSize,
    message: config.isConfigured
      ? `Gemini AI configured (${config.model}, batch size ${config.batchSize}).`
      : "GEMINI_API_KEY is not configured in .env.local.",
  };

  return NextResponse.json(payload, { status: 200 });
}
