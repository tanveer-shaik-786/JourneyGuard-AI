"use client";

import type {
  AnalysisProgressState,
  AnalysisStatus,
} from "@/types/ai";
import { formatNumber } from "@/lib/utils";

interface AnalysisProgressProps {
  status: AnalysisStatus;
  progress: AnalysisProgressState;
  onCancel: () => void;
}

export default function AnalysisProgress({
  status,
  progress,
  onCancel,
}: AnalysisProgressProps) {
  const isSummarizing = status === "summarizing";
  const pct = isSummarizing ? 95 : Math.max(4, progress.percentage);

  return (
    <div className="space-y-4">
      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">
              {isSummarizing
                ? "Generating executive summary"
                : "Analyzing customer journey sessions"}
            </h2>
            <p className="text-muted mt-0.5 text-xs">
              {isSummarizing
                ? "Synthesizing findings from aggregated TypeScript statistics"
                : `Batch ${progress.completedBatches} of ${progress.totalBatches} · ${formatNumber(progress.processedRecords)} of ${formatNumber(progress.totalRecords)} sessions completed`}
            </p>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
          >
            Cancel analysis
          </button>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">
              {progress.failedBatches > 0
                ? `${progress.failedBatches} batch(es) failed`
                : "Processing structured AI responses"}
            </span>
            <span className="font-medium tabular-nums">{pct}%</span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-[3px] bg-[var(--track)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* MINIMAL SKELETON LOADERS */}
      <div className="stats-grid">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="surface-card p-5">
            <div className="h-3 w-24 rounded bg-[var(--surface-subtle)]" />
            <div className="mt-3 h-7 w-20 rounded bg-[var(--surface-subtle)]" />
            <div className="mt-3 h-3 w-28 rounded bg-[var(--surface-subtle)]" />
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        {[1, 2].map((panel) => (
          <div key={panel} className="surface-card p-5">
            <div className="h-4 w-40 rounded bg-[var(--surface-subtle)]" />
            <div className="mt-2 h-3 w-52 rounded bg-[var(--surface-subtle)]" />
            <div className="mt-4 h-[210px] rounded-[6px] bg-[var(--surface-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
