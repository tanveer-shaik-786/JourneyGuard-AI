"use client";

import { AlertCircle, RefreshCw, RotateCcw } from "lucide-react";

interface AnalysisErrorProps {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}

export default function AnalysisError({
  message,
  onRetry,
  onReset,
}: AnalysisErrorProps) {
  const isConfigIssue =
    message.toLowerCase().includes("gemini_api_key") ||
    message.toLowerCase().includes(".env.local");

  return (
    <section
      role="alert"
      className="surface-card border-red-500/35 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
          />

          <div>
            <h2 className="text-sm font-semibold text-red-700 dark:text-red-400">
              AI analysis failed
            </h2>
            <p className="text-muted mt-1 text-xs leading-5">
              {message}
            </p>
            {isConfigIssue && (
              <p className="text-muted mt-1.5 text-xs">
                Configure <code>GEMINI_API_KEY</code> and{" "}
                <code>GEMINI_MODEL</code> in <code>.env.local</code>{" "}
                and restart the server. Synthetic scores are not
                substituted on API failure.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={onRetry}
          >
            <RefreshCw size={14} /> Retry analysis
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={onReset}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>
    </section>
  );
}
