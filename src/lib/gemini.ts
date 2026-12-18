import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import {
  RETRYABLE_HTTP_STATUSES,
  RetryableRequestError,
  withRetry,
} from "@/lib/batch";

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
  apiKeyConfigured: boolean;
  modelConfigured: boolean;
  isConfigured: boolean;
}

export interface GeminiProviderErrorDetails {
  httpStatus: number;
  providerCode?: number;
  providerStatus?: string;
  reason?: string;
  providerMessage: string;
  invalidField?: string;
  model?: string;
  apiMethod?: string;
}

export interface ParsedGeminiError {
  status: number;
  message: string;
  code?: string;
  retryAfterMs?: number;
  details: GeminiProviderErrorDetails;
}

export interface GeminiConnectionVerification {
  verified: boolean;
  checkedAt: string;
  error?: string;
  code?: string;
  cached?: boolean;
}

function getHealthCacheTtlMs(): number {
  const raw = process.env.HEALTH_CHECK_CACHE_TTL_MS;
  if (!raw) return 300_000; // 5 minutes default to avoid billable health polling
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 5_000
    ? Math.floor(parsed)
    : 300_000;
}

let cachedVerification: {
  fingerprint: string;
  expiresAt: number;
  result: GeminiConnectionVerification;
} | null = null;

export function getCachedGeminiVerification(): GeminiConnectionVerification | null {
  const config = getGeminiConfig();
  if (!config.isConfigured || !cachedVerification) return null;

  const fingerprint = crypto
    .createHash("sha256")
    .update(`${config.apiKey}:${config.model}`)
    .digest("hex");

  if (
    cachedVerification.fingerprint === fingerprint &&
    Date.now() < cachedVerification.expiresAt
  ) {
    return { ...cachedVerification.result, cached: true };
  }

  return null;
}

export function recordGeminiVerificationResult(
  verified: boolean,
  error?: string,
  code?: string
): void {
  const config = getGeminiConfig();
  if (!config.isConfigured) return;

  const fingerprint = crypto
    .createHash("sha256")
    .update(`${config.apiKey}:${config.model}`)
    .digest("hex");

  cachedVerification = {
    fingerprint,
    expiresAt: Date.now() + (verified ? getHealthCacheTtlMs() : 30_000),
    result: {
      verified,
      checkedAt: new Date().toISOString(),
      error,
      code,
      cached: false,
    },
  };
}

function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_KEY]")
    .replace(/gen-[0-9A-Za-z\-_]{10,}/gi, "[REDACTED_KEY]")
    .replace(/Bearer\s+[0-9A-Za-z\-_.]+/gi, "Bearer [REDACTED]");
}

export function getGeminiConfig(): GeminiServerConfig {
  const rawKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() ?? "";

  const parsedBatchSize = Number(process.env.AI_BATCH_SIZE ?? "20");
  const batchSize =
    Number.isFinite(parsedBatchSize) && parsedBatchSize >= 1
      ? Math.min(50, Math.floor(parsedBatchSize))
      : 20;

  const apiKeyConfigured = !PLACEHOLDER_KEYS.has(rawKey);
  const modelConfigured = !PLACEHOLDER_MODELS.has(model);

  return {
    apiKey: rawKey,
    model,
    batchSize,
    apiKeyConfigured,
    modelConfigured,
    isConfigured: apiKeyConfigured && modelConfigured,
  };
}

export function getGeminiModel(): string {
  const model = process.env.GEMINI_MODEL?.trim();
  if (!model || PLACEHOLDER_MODELS.has(model)) {
    throw new Error(
      "GEMINI_MODEL is not configured. Set GEMINI_MODEL in .env.local and restart the server."
    );
  }
  return model;
}

export function getGeminiClient(): {
  client: GoogleGenAI;
  config: GeminiServerConfig;
} {
  const config = getGeminiConfig();

  if (!config.apiKeyConfigured) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add a valid key to .env.local and restart the server."
    );
  }

  if (config.apiKey.startsWith("gen-lang-client-")) {
    throw new Error(
      "GEMINI_API_KEY appears to be a Google Cloud Project ID (gen-lang-client-...) rather than a Gemini API key. Copy your API key from Google AI Studio into .env.local and restart the server."
    );
  }

  if (!config.modelConfigured) {
    throw new Error(
      "GEMINI_MODEL is not configured. Set GEMINI_MODEL in .env.local and restart the server."
    );
  }

  return {
    client: new GoogleGenAI({ apiKey: config.apiKey }),
    config,
  };
}

interface ParsedProviderJson {
  code?: number;
  status?: string;
  message?: string;
  reason?: string;
  invalidField?: string;
  retryDelayMs?: number;
}

function parseDurationToMs(raw: unknown): number | undefined {
  if (typeof raw !== "string") return undefined;
  const match = /^(\d+(?:\.\d+)?)s$/i.exec(raw.trim());
  if (!match) return undefined;
  return Math.min(60_000, Math.round(Number(match[1]) * 1000));
}

function tryParseErrorJson(raw: string): ParsedProviderJson | null {
  const jsonStart = raw.indexOf("{");
  if (jsonStart === -1) return null;

  try {
    const parsed = JSON.parse(raw.slice(jsonStart)) as {
      error?: {
        code?: number;
        status?: string;
        message?: string;
        details?: Array<{
          reason?: string;
          retryDelay?: string;
          fieldViolations?: Array<{ field?: string; description?: string }>;
        }>;
      };
    };

    if (!parsed.error) return null;

    const nested =
      typeof parsed.error.message === "string" &&
      parsed.error.message.trim().startsWith("{")
        ? tryParseErrorJson(parsed.error.message)
        : null;

    if (nested) {
      return {
        code: nested.code ?? parsed.error.code,
        status: nested.status ?? parsed.error.status,
        message: nested.message ?? parsed.error.message,
        reason: nested.reason,
        invalidField: nested.invalidField,
        retryDelayMs: nested.retryDelayMs,
      };
    }

    const reasonDetail = parsed.error.details?.find((d) => d.reason)?.reason;
    const retryDelayDetail = parsed.error.details?.find(
      (d) => d.retryDelay
    )?.retryDelay;
    const fieldDetail = parsed.error.details
      ?.flatMap((d) => d.fieldViolations ?? [])
      .find((v) => v.field)?.field;

    return {
      code: parsed.error.code,
      status: parsed.error.status,
      message: parsed.error.message,
      reason: reasonDetail,
      invalidField: fieldDetail,
      retryDelayMs: parseDurationToMs(retryDelayDetail),
    };
  } catch {
    return null;
  }
}

function extractEmbeddedApiDetails(rawMessage: string): ParsedProviderJson {
  const jsonParsed = tryParseErrorJson(rawMessage);
  if (jsonParsed) return jsonParsed;

  const codeMatch = rawMessage.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  return {
    code: codeMatch ? Number(codeMatch[1]) : undefined,
    message: rawMessage,
  };
}

export function parseGeminiApiError(
  error: unknown,
  modelName?: string,
  apiMethod: string = "models.generateContent"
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
    rawMessage.includes("GEMINI_MODEL is not configured") ||
    rawMessage.includes("Google Cloud Project ID")
  ) {
    return {
      status: 503,
      message: rawMessage,
      code: "CONFIG_ERROR",
      details: {
        httpStatus: 503,
        providerMessage: rawMessage,
        model: modelName,
        apiMethod,
      },
    };
  }

  const embedded = extractEmbeddedApiDetails(rawMessage);
  const httpStatus = statusFromError ?? embedded.code ?? 502;
  const cleanDetail = redactSecrets(
    (embedded.message ?? rawMessage).replace(/\s+/g, " ").trim()
  );

  const details: GeminiProviderErrorDetails = {
    httpStatus,
    providerCode: embedded.code,
    providerStatus: embedded.status,
    reason: embedded.reason,
    providerMessage: cleanDetail.slice(0, 260),
    invalidField: embedded.invalidField,
    model: modelName,
    apiMethod,
  };

  if (
    embedded.reason === "API_KEY_INVALID" ||
    cleanDetail.toLowerCase().includes("api key not valid")
  ) {
    return {
      status: 401,
      message: `Gemini API key is invalid (${embedded.reason ?? "API_KEY_INVALID"}). Update GEMINI_API_KEY in .env.local and restart the server.`,
      code: "CONFIG_ERROR",
      details,
    };
  }

  switch (httpStatus) {
    case 400:
      return {
        status: 400,
        message: `Gemini rejected the request (400${embedded.reason ? ` ${embedded.reason}` : ""}${modelName ? `, model "${modelName}"` : ""}, ${apiMethod}): ${cleanDetail.slice(0, 180)}`,
        code: "BAD_REQUEST",
        details,
      };
    case 401:
      return {
        status: 401,
        message: `Gemini API authentication failed (401 Unauthorized): ${cleanDetail.slice(0, 160)}`,
        code: "CONFIG_ERROR",
        details,
      };
    case 403:
      return {
        status: 403,
        message: `Gemini API access denied (403 Forbidden): ${cleanDetail.slice(0, 160)}`,
        code: "CONFIG_ERROR",
        details,
      };
    case 404:
      return {
        status: 404,
        message: `Configured Gemini model${modelName ? ` "${modelName}"` : ""} was not found or is unavailable for ${apiMethod} (404).`,
        code: "CONFIG_ERROR",
        details,
      };
    case 429:
      return {
        status: 429,
        message:
          "Gemini API rate limit or quota exceeded (429). Wait briefly or retry failed batches.",
        code: "RATE_LIMIT",
        retryAfterMs: embedded.retryDelayMs,
        details,
      };
    case 500:
    case 502:
    case 503:
    case 504:
      return {
        status: httpStatus,
        message: `Gemini AI service temporarily returned HTTP ${httpStatus}. Please retry in a few moments.`,
        code: "SERVICE_UNAVAILABLE",
        retryAfterMs: embedded.retryDelayMs,
        details,
      };
    default:
      return {
        status: httpStatus >= 400 && httpStatus < 600 ? httpStatus : 502,
        message:
          cleanDetail.length > 0 && cleanDetail.length <= 240
            ? cleanDetail
            : "Failed to communicate with Gemini AI. Please retry.",
        details,
      };
  }
}

export interface ExecuteGeminiOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  signal?: AbortSignal;
  apiMethod?: string;
}

/**
 * Centralized server-side Gemini request handler.
 * Enforces timeouts, cancellation, exponential backoff with jitter on
 * transient 429/500/502/503/504 errors (respecting retryDelay), and never
 * retries invalid credentials (401/403), invalid payloads (400), or 404.
 */
export async function executeGeminiRequest<T>(
  operation: (ctx: {
    client: GoogleGenAI;
    config: GeminiServerConfig;
    signal: AbortSignal;
  }) => Promise<T>,
  options: ExecuteGeminiOptions = {}
): Promise<T> {
  const {
    timeoutMs = 45_000,
    maxRetries = 3,
    baseDelayMs = 1000,
    signal: outerSignal,
    apiMethod = "models.generateContent",
  } = options;

  const { client, config } = getGeminiClient();

  return withRetry(
    async () => {
      const timeoutController = new AbortController();
      const timer = setTimeout(() => timeoutController.abort(), timeoutMs);
      const onOuterAbort = () => timeoutController.abort();
      outerSignal?.addEventListener("abort", onOuterAbort, { once: true });

      try {
        const res = await operation({
          client,
          config,
          signal: timeoutController.signal,
        });
        recordGeminiVerificationResult(true);
        return res;
      } catch (error) {
        if (outerSignal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        if (timeoutController.signal.aborted) {
          throw new RetryableRequestError(
            `Gemini request timed out after ${Math.round(timeoutMs / 1000)}s.`,
            504
          );
        }

        const parsed = parseGeminiApiError(error, config.model, apiMethod);
        if (
          parsed.code !== "CONFIG_ERROR" &&
          parsed.code !== "BAD_REQUEST" &&
          RETRYABLE_HTTP_STATUSES.has(parsed.status)
        ) {
          throw new RetryableRequestError(
            parsed.message,
            parsed.status,
            parsed.retryAfterMs
          );
        }

        recordGeminiVerificationResult(false, parsed.message, parsed.code);
        throw error;
      } finally {
        clearTimeout(timer);
        outerSignal?.removeEventListener("abort", onOuterAbort);
      }
    },
    {
      maxRetries,
      baseDelayMs,
      signal: outerSignal,
      isRetryable: (err) => err instanceof RetryableRequestError,
    }
  );
}

/**
 * Verifies live Gemini generation capability and caches the result for a
 * configurable TTL (default 5 min) keyed by SHA-256 of API key + model.
 */
export async function verifyGeminiConnection(
  forceRefresh = false
): Promise<GeminiConnectionVerification> {
  const config = getGeminiConfig();
  const now = new Date().toISOString();

  if (!config.apiKeyConfigured) {
    return {
      verified: false,
      checkedAt: now,
      code: "CONFIG_ERROR",
      error: "GEMINI_API_KEY is not configured in .env.local.",
    };
  }

  if (config.apiKey.startsWith("gen-lang-client-")) {
    return {
      verified: false,
      checkedAt: now,
      code: "CONFIG_ERROR",
      error:
        "GEMINI_API_KEY in .env.local is a Google Cloud Project ID (gen-lang-client-...) instead of a Gemini API key.",
    };
  }

  if (!config.modelConfigured) {
    return {
      verified: false,
      checkedAt: now,
      code: "CONFIG_ERROR",
      error: "GEMINI_MODEL is not configured in .env.local.",
    };
  }

  const fingerprint = crypto
    .createHash("sha256")
    .update(`${config.apiKey}:${config.model}`)
    .digest("hex");

  if (
    !forceRefresh &&
    cachedVerification &&
    cachedVerification.fingerprint === fingerprint &&
    Date.now() < cachedVerification.expiresAt
  ) {
    return { ...cachedVerification.result, cached: true };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const client = new GoogleGenAI({ apiKey: config.apiKey });
    await client.models.generateContent({
      model: config.model,
      contents: "Reply OK",
      config: {
        maxOutputTokens: 4,
        abortSignal: controller.signal,
      },
    });

    const result: GeminiConnectionVerification = {
      verified: true,
      checkedAt: new Date().toISOString(),
      cached: false,
    };
    cachedVerification = {
      fingerprint,
      expiresAt: Date.now() + getHealthCacheTtlMs(),
      result,
    };
    return result;
  } catch (error) {
    const parsed = parseGeminiApiError(
      error,
      config.model,
      "models.generateContent"
    );
    const result: GeminiConnectionVerification = {
      verified: false,
      checkedAt: new Date().toISOString(),
      error: parsed.message,
      code: parsed.code,
      cached: false,
    };
    cachedVerification = {
      fingerprint,
      expiresAt: Date.now() + 30_000,
      result,
    };
    return result;
  } finally {
    clearTimeout(timeout);
  }
}
