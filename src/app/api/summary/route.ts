import { NextResponse } from "next/server";
import { getGeminiConfig, parseGeminiApiError } from "@/lib/gemini";
import { summaryRequestSchema } from "@/lib/validation";
import { generateSummary } from "@/services/gemini.service";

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

  const parsed = summaryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid aggregated statistics payload.",
      },
      { status: 400 }
    );
  }

  try {
    const summary = await generateSummary(parsed.data);
    return NextResponse.json(summary, { status: 200 });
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
