"use client";

import type {
  RecoveryActionStatusType,
  RecoveryCandidate,
} from "@/types/recovery";
import { getRecoveryPriorityColor } from "@/lib/priority";
import { formatCurrency } from "@/lib/utils";
import RecoveryActionStatus from "./RecoveryActionStatus";

interface RecoveryDetailsProps {
  candidate: RecoveryCandidate;
  cartBenchmark: number;
  onUpdateStatus: (
    sessionId: string,
    status: RecoveryActionStatusType
  ) => void;
}

export default function RecoveryDetails({
  candidate,
  cartBenchmark,
  onUpdateStatus,
}: RecoveryDetailsProps) {
  const priorityColor = getRecoveryPriorityColor(
    candidate.recoveryPriority
  );

  return (
    <section className="surface-card p-6">
      <div className="border-divider flex flex-wrap items-start justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">
              Recovery intervention details · {candidate.customerId}
            </h2>
            <span className="text-muted text-xs">
              Session {candidate.sessionId}
            </span>
            <span
              className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
              style={{
                color: priorityColor,
                borderColor: `${priorityColor}40`,
                background: `${priorityColor}12`,
              }}
            >
              {candidate.recoveryPriority} priority ({candidate.priorityScore}
              /100)
            </span>
          </div>

          <p className="text-muted mt-1 text-xs leading-5">
            {candidate.explanation}
          </p>
        </div>

        <RecoveryActionStatus
          status={candidate.actionStatus}
          onChange={(nextStatus) =>
            onUpdateStatus(candidate.sessionId, nextStatus)
          }
        />
      </div>

      {/* PRIORITY FORMULA BREAKDOWN */}
      <div className="border-divider mt-4 grid grid-cols-2 divide-y border-b pb-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="py-1.5 sm:py-0 sm:pr-4">
          <p className="text-muted text-[11px]">
            Abandonment risk (60%)
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">
            {candidate.riskScore}/100 ({candidate.riskClassification})
          </p>
        </div>
        <div className="py-1.5 sm:px-4 sm:py-0">
          <p className="text-muted text-[11px]">
            Cart value norm. (25%)
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">
            {candidate.cartValue !== null
              ? `${formatCurrency(candidate.cartValue)} (${candidate.normalizedCartValue}/100)`
              : "Unknown (0/100)"}
          </p>
        </div>
        <div className="py-1.5 sm:px-4 sm:py-0">
          <p className="text-muted text-[11px]">
            Evidence strength (15%)
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">
            {candidate.evidenceStrength}/100
          </p>
        </div>
        <div className="py-1.5 sm:pl-4 sm:py-0">
          <p className="text-muted text-[11px]">
            Priority score (P)
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">
            {candidate.priorityScore}/100
          </p>
        </div>
      </div>

      <p className="text-muted mt-2 text-[11px]">
        Heuristic priority formula: P = 0.6R + 0.25V + 0.15E (benchmark{" "}
        {formatCurrency(cartBenchmark)}). Recovery priority is distinct
        from AI-estimated abandonment risk.
      </p>

      {/* STRUCTURED RECOMMENDATIONS */}
      <div className="mt-5 space-y-3">
        <h3 className="text-muted text-xs font-semibold tracking-wider uppercase">
          Structured recovery recommendations (
          {candidate.recommendations.length})
        </h3>

        <div className="grid gap-3 md:grid-cols-2">
          {candidate.recommendations.map((rec) => (
            <div
              key={rec.id}
              className="surface-subtle space-y-2 p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--accent)]">
                  {rec.frictionLabel}
                </span>
                <span className="text-muted">{rec.suggestedTiming}</span>
              </div>

              <p className="text-sm font-medium">
                {rec.recommendedAction}
              </p>

              <p className="text-muted leading-5">
                <span className="font-medium text-[var(--foreground)]">
                  Reason:
                </span>{" "}
                {rec.reason}
              </p>

              <p className="text-muted leading-5">
                <span className="font-medium text-[var(--foreground)]">
                  Channel:
                </span>{" "}
                {rec.suggestedChannel}
              </p>

              <p className="text-muted leading-5">
                <span className="font-medium text-[var(--foreground)]">
                  Qualitative benefit:
                </span>{" "}
                {rec.expectedBenefit}
              </p>

              <p className="text-muted leading-5">
                <span className="font-medium text-[var(--foreground)]">
                  Eligibility:
                </span>{" "}
                {rec.eligibilityConditions}
              </p>

              {rec.supportingEvidence.length > 0 && (
                <div className="border-divider border-t pt-2">
                  <p className="text-muted font-medium">
                    Supporting evidence:
                  </p>
                  <ul className="text-muted mt-1 space-y-0.5">
                    {rec.supportingEvidence.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
