import { NextResponse } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, number[]>();

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1
    ? Math.floor(parsed)
    : fallback;
}

export function getEndpointRateLimitConfig(
  endpoint: "analyze" | "summary" | "chat"
): { maxRequests: number; windowMs: number } {
  const windowMs = readPositiveIntEnv("RATE_LIMIT_WINDOW_MS", 60_000);
  if (endpoint === "analyze") {
    return {
      maxRequests: readPositiveIntEnv("RATE_LIMIT_ANALYZE_MAX", 60),
      windowMs,
    };
  }
  if (endpoint === "summary") {
    return {
      maxRequests: readPositiveIntEnv("RATE_LIMIT_SUMMARY_MAX", 30),
      windowMs,
    };
  }
  return {
    maxRequests: readPositiveIntEnv("RATE_LIMIT_CHAT_MAX", 24),
    windowMs,
  };
}

export function checkSlidingWindowRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const timestamps = buckets.get(bucketKey) ?? [];
  const active = timestamps.filter((ts) => now - ts < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(bucketKey, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  buckets.set(bucketKey, active);

  // Prevent unbounded Map growth in long-running processes
  if (buckets.size > 2000) {
    for (const [key, list] of buckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) {
        buckets.delete(key);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - active.length),
    retryAfterSeconds: 0,
  };
}

export function enforceApiRateLimit(
  request: Request,
  endpoint: "analyze" | "summary" | "chat"
): NextResponse | null {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local-client";
  const { maxRequests, windowMs } = getEndpointRateLimitConfig(endpoint);
  const result = checkSlidingWindowRateLimit(
    `${endpoint}:${clientIp}`,
    maxRequests,
    windowMs
  );

  if (!result.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded for /api/${endpoint}. Please wait ${result.retryAfterSeconds}s and retry.`,
        code: "RATE_LIMIT",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfterSeconds),
        },
      }
    );
  }

  return null;
}

export function enforceRequestBodyLimit(
  rawText: string,
  maxBytes: number = 512 * 1024
): NextResponse | null {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    return NextResponse.json(
      {
        error: `Request payload exceeds maximum allowed size (${Math.round(maxBytes / 1024)} KB).`,
        code: "PAYLOAD_TOO_LARGE",
      },
      { status: 413 }
    );
  }
  return null;
}
