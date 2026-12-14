"use client";

import type { FrictionPoint } from "@/types/analysis";
import { formatNumber } from "@/lib/utils";

interface AIInsightsProps {
  summary: string;
  recommendations: string[];
  frictionPoints?: FrictionPoint[];
  keyFindings?: string[];
  rootCauses?: string[];
  businessImprovements?: string[];
  shortTermActions?: string[];
  longTermImprovements?: string[];
  operationalRecommendations?: string[];
  isIncomplete?: boolean;
  summaryError?: string;
}

export default function AIInsights({
  summary,
  recommendations,
  frictionPoints = [],
  keyFindings = [],
  rootCauses = [],
  businessImprovements = [],
  shortTermActions = [],
  longTermImprovements = [],
  operationalRecommendations = [],
  isIncomplete = false,
  summaryError,
}: AIInsightsProps) {
  return (
    <section className="surface-card p-6">
      <div className="border-divider flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-base font-semibold">
            Executive intelligence report
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Business-level analysis derived from aggregated session metrics
          </p>
        </div>

        {isIncomplete && (
          <span className="rounded-[6px] border border-amber-600/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
            Partial dataset analyzed
          </span>
        )}
      </div>

      <div className="mt-5 space-y-6">
        {/* EXECUTIVE SUMMARY */}
        <div>
          <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
            Executive summary
          </h3>
          <p className="mt-2 text-sm leading-6">{summary}</p>
          {summaryError && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              AI summary service note: {summaryError}
            </p>
          )}
        </div>

        {/* KEY FINDINGS & MAJOR FRICTION POINTS */}
        {(keyFindings.length > 0 || frictionPoints.length > 0) && (
          <div className="border-divider grid gap-6 border-t pt-5 md:grid-cols-2">
            {keyFindings.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                  Key findings
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm leading-6">
                  {keyFindings.map((finding, index) => (
                    <li key={index} className="text-muted">
                      • {finding}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {frictionPoints.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                  Major friction points
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm">
                  {frictionPoints.slice(0, 5).map((point) => (
                    <li
                      key={point.name}
                      className="flex items-center justify-between border-b border-divider pb-1.5 last:border-b-0"
                    >
                      <span>{point.name}</span>
                      <span className="text-muted text-xs tabular-nums">
                        {formatNumber(point.count)} session(s)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* LIKELY ROOT CAUSES */}
        {rootCauses.length > 0 && (
          <div className="border-divider border-t pt-5">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
              Likely root causes
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm leading-6">
              {rootCauses.map((cause, index) => (
                <li key={index} className="text-muted">
                  • {cause}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* NUMBERED RECOVERY STRATEGIES & BUSINESS IMPROVEMENTS */}
        <div className="border-divider grid gap-6 border-t pt-5 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
              Recommended recovery strategies
            </h3>
            <ol className="mt-2.5 space-y-2 text-sm leading-6">
              {recommendations.map((recommendation, index) => (
                <li key={index} className="flex gap-2.5">
                  <span className="text-muted w-5 shrink-0 font-medium tabular-nums">
                    {index + 1}.
                  </span>
                  <span>{recommendation}</span>
                </li>
              ))}
            </ol>
          </div>

          {businessImprovements.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                Business improvement opportunities
              </h3>
              <ol className="mt-2.5 space-y-2 text-sm leading-6">
                {businessImprovements.map((improvement, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="text-muted w-5 shrink-0 font-medium tabular-nums">
                      {index + 1}.
                    </span>
                    <span className="text-muted">{improvement}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {(shortTermActions.length > 0 ||
          longTermImprovements.length > 0 ||
          operationalRecommendations.length > 0) && (
          <div className="border-divider grid gap-6 border-t pt-5 md:grid-cols-3">
            {shortTermActions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                  Short-term recovery actions
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-muted">
                  {shortTermActions.map((item, index) => (
                    <li key={index}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {longTermImprovements.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                  Long-term CX improvements
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-muted">
                  {longTermImprovements.map((item, index) => (
                    <li key={index}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {operationalRecommendations.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wider uppercase text-muted">
                  Operational recommendations
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-muted">
                  {operationalRecommendations.map((item, index) => (
                    <li key={index}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
