export function createBatches<T>(
  items: T[],
  batchSize: number = 20
): T[][] {
  const safeSize = Math.max(1, Math.floor(batchSize));
  const batches: T[][] = [];

  for (let index = 0; index < items.length; index += safeSize) {
    batches.push(items.slice(index, index + safeSize));
  }

  return batches;
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  isRetryable?: (error: unknown) => boolean;
}

export const RETRYABLE_HTTP_STATUSES = new Set([
  408, 429, 500, 502, 503, 504,
]);

export class RetryableRequestError extends Error {
  readonly status: number;
  readonly retryAfterMs?: number;

  constructor(message: string, status: number, retryAfterMs?: number) {
    super(message);
    this.name = "RetryableRequestError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export function parseRetryAfterHeader(
  headerValue: string | null | undefined
): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(60_000, Math.round(seconds * 1000));
  }

  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    const diff = parsedDate - Date.now();
    return diff > 0 ? Math.min(60_000, diff) : undefined;
  }

  return undefined;
}

function defaultIsRetryable(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") {
    return false;
  }

  if (error instanceof RetryableRequestError) {
    return RETRYABLE_HTTP_STATUSES.has(error.status);
  }

  return true;
}

function waitWithAbort(
  ms: number,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function withRetry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelayMs = 1000,
    maxDelayMs = 15_000,
    signal,
    isRetryable = defaultIsRetryable,
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;

      if (attempt >= maxRetries || !isRetryable(error)) {
        throw error;
      }

      const jitter = Math.floor(Math.random() * 350);
      const exponential = Math.min(
        maxDelayMs,
        baseDelayMs * Math.pow(2, attempt) + jitter
      );
      const retryAfter =
        error instanceof RetryableRequestError &&
        typeof error.retryAfterMs === "number"
          ? Math.min(60_000, error.retryAfterMs + jitter)
          : undefined;

      const delayMs =
        retryAfter !== undefined
          ? Math.max(retryAfter, exponential)
          : exponential;

      await waitWithAbort(delayMs, signal);
    }
  }

  throw lastError;
}
