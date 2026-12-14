import { NextResponse } from "next/server";
import { getGeminiConfig, parseGeminiApiError } from "@/lib/gemini";
import { analyzeRequestSchema } from "@/lib/validation";
import { analyzeBatch } from "@/services/gemini.service";

export async function POST(request: Request) {
  const config = getGeminiConfig();
  if (!config.isConfigured) {
    return NextResponse.json(
      {
        error:
          "Gemini AI is not configured on the server. Set GEMINI_API_KEY and GEMINI_MODEL in .env.local and restart the server.",
        code: "CONFIG_ERROR",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid batch request payload.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeBatch(parsed.data.records);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const parsedError = parseGeminiApiError(error, config.model);
    return NextResponse.json(
      {
        error: parsedError.message,
        ...(parsedError.code ? { code: parsedError.code } : {}),
      },
      { status: parsedError.status }
    );
  }
}
