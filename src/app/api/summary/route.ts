import { NextResponse } from "next/server";
import { getGeminiConfig, parseGeminiApiError } from "@/lib/gemini";
import {
  enforceApiRateLimit,
  enforceRequestBodyLimit,
} from "@/lib/rate-limit";
import { summaryRequestSchema } from "@/lib/validation";
import { generateSummary } from "@/services/gemini.service";

export async function POST(request: Request) {
  const rateLimitResponse = enforceApiRateLimit(request, "summary");
  if (rateLimitResponse) return rateLimitResponse;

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

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 }
    );
  }

  const sizeLimitResponse = enforceRequestBodyLimit(rawBody, 256 * 1024);
  if (sizeLimitResponse) return sizeLimitResponse;

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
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
    const summary = await generateSummary(parsed.data, request.signal);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    const parsedError = parseGeminiApiError(
      error,
      config.model,
      "models.generateContent"
    );
    return NextResponse.json(
      {
        error: parsedError.message,
        ...(parsedError.code ? { code: parsedError.code } : {}),
        details: parsedError.details,
      },
      {
        status: parsedError.status,
        ...(parsedError.retryAfterMs
          ? {
              headers: {
                "Retry-After": String(
                  Math.max(1, Math.ceil(parsedError.retryAfterMs / 1000))
                ),
              },
            }
          : {}),
      }
    );
  }
}
