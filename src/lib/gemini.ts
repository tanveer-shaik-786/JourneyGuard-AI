import { GoogleGenAI } from "@google/genai";

const PLACEHOLDER_KEYS = new Set([
  "",
  "your_gemini_api_key",
  "YOUR_GEMINI_API_KEY",
]);

const PLACEHOLDER_MODELS = new Set([
  "",
  "your_available_gemini_model_id",
]);

export interface GeminiServerConfig {
  apiKey: string;
  model: string;
  batchSize: number;
  isConfigured: boolean;
}

export interface ParsedGeminiError {
  status: number;
  message: string;
  code?: string;
}

export function getGeminiConfig(): GeminiServerConfig {
  const rawKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() ?? "";

  const parsedBatchSize = Number(
    process.env.AI_BATCH_SIZE ?? "20"
  );
  const batchSize =
    Number.isFinite(parsedBatchSize) && parsedBatchSize >= 1
      ? Math.min(50, Math.floor(parsedBatchSize))
      : 20;

  return {
    apiKey: rawKey,
    model,
    batchSize,
    isConfigured:
      !PLACEHOLDER_KEYS.has(rawKey) &&
      !PLACEHOLDER_MODELS.has(model),
  };
}

export function getGeminiClient(): {
  client: GoogleGenAI;
  config: GeminiServerConfig;
} {
  const config = getGeminiConfig();

  if (PLACEHOLDER_KEYS.has(config.apiKey)) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add a valid key to .env.local and restart the server."
    );
  }

  if (PLACEHOLDER_MODELS.has(config.model)) {
    throw new Error(
      "GEMINI_MODEL is not configured. Set GEMINI_MODEL in .env.local and restart the server."
    );
  }

  return {
    client: new GoogleGenAI({ apiKey: config.apiKey }),
    config,
  };
}

function extractEmbeddedApiDetails(rawMessage: string): {
  code?: number;
  detail?: string;
} {
  const jsonStart = rawMessage.indexOf("{");
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: { code?: number; message?: string };
      };
      if (parsed.error) {
        return {
          code: parsed.error.code,
          detail: parsed.error.message,
        };
      }
    } catch {
      // Fall through to regex inspection
    }
  }

  const codeMatch = rawMessage.match(/\b(400|401|403|404|429|503)\b/);
  return {
    code: codeMatch ? Number(codeMatch[1]) : undefined,
    detail: rawMessage,
  };
}

export function parseGeminiApiError(
  error: unknown,
  modelName?: string
): ParsedGeminiError {
  const statusFromError =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
      ? (error as { status: number }).status
      : undefined;

  const rawMessage =
    error instanceof Error
      ? error.message
      : "Unexpected Gemini API error.";

  if (
    rawMessage.includes("GEMINI_API_KEY is not configured") ||
    rawMessage.includes("GEMINI_MODEL is not configured")
  ) {
    return {
      status: 503,
      message: rawMessage,
      code: "CONFIG_ERROR",
    };
  }

  const embedded = extractEmbeddedApiDetails(rawMessage);
  const status = statusFromError ?? embedded.code ?? 502;
  const cleanDetail = (embedded.detail ?? rawMessage)
    .replace(/\s+/g, " ")
    .trim();

  switch (status) {
    case 400:
      return {
        status: 400,
        message:
          "Gemini rejected the request payload (400 Bad Request). Verify the input schema and model parameters.",
        code: "BAD_REQUEST",
      };
    case 401:
      return {
        status: 401,
        message:
          "Gemini API authentication failed (401 Unauthorized). Check GEMINI_API_KEY in .env.local.",
        code: "CONFIG_ERROR",
      };
    case 403:
      return {
        status: 403,
        message:
          "Gemini API access denied (403 Forbidden). Verify your API key permissions and project billing/quota.",
        code: "CONFIG_ERROR",
      };
    case 404:
      return {
        status: 404,
        message: `Configured Gemini model${modelName ? ` "${modelName}"` : ""} was not found or is unavailable (404). Update GEMINI_MODEL in .env.local.`,
        code: "CONFIG_ERROR",
      };
    case 429:
      return {
        status: 429,
        message:
          "Gemini API rate limit or quota exceeded (429). Wait briefly or reduce dataset size and retry.",
        code: "RATE_LIMIT",
      };
    case 503:
      return {
        status: 503,
        message:
          "Gemini AI service is temporarily unavailable (503). Please retry in a few moments.",
        code: "SERVICE_UNAVAILABLE",
      };
    default:
      return {
        status: status >= 400 && status < 600 ? status : 502,
        message:
          cleanDetail.length > 0 && cleanDetail.length <= 220
            ? cleanDetail
            : "Failed to communicate with Gemini AI. Please retry.",
      };
  }
}
