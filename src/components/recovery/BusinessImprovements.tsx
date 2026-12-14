"use client";

import type { AnalysisResult } from "@/types/analysis";

interface BusinessImprovementsProps {
  analysis: AnalysisResult;
}

export default function BusinessImprovements({
  analysis,
}: BusinessImprovementsProps) {
  const shortTerm = analysis.shortTermActions ?? [];
  const longTerm = analysis.longTermImprovements ?? [];
  const operational = analysis.operationalRecommendations ?? [];
  const improvements = analysis.businessImprovements ?? [];

  if (
    !shortTerm.length &&
    !longTerm.length &&
    !operational.length &&
    !improvements.length
  ) {
    return null;
  }

  return (
    <section className="surface-card p-6">
      <div className="border-divider border-b pb-4">
        <h2 className="text-base font-semibold">
          Business-level recovery & CX improvement plan
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Distinguishes observed friction trends from AI-inferred
          operational recommendations without guaranteed outcome claims
        </p>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {shortTerm.length > 0 && (
          <div>
            <h3 className="text-muted text-xs font-semibold tracking-wider uppercase">
              Short-term recovery actions
            </h3>
            <ol className="mt-2.5 space-y-1.5 text-xs leading-5">
              {shortTerm.map((item, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted w-4 shrink-0 tabular-nums">
                    {index + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {longTerm.length > 0 && (
          <div>
            <h3 className="text-muted text-xs font-semibold tracking-wider uppercase">
              Long-term CX improvements
            </h3>
            <ol className="mt-2.5 space-y-1.5 text-xs leading-5">
              {longTerm.map((item, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted w-4 shrink-0 tabular-nums">
                    {index + 1}.
                  </span>
                  <span className="text-muted">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {improvements.length > 0 && (
          <div>
            <h3 className="text-muted text-xs font-semibold tracking-wider uppercase">
              Priority business improvements
            </h3>
            <ol className="mt-2.5 space-y-1.5 text-xs leading-5">
              {improvements.map((item, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted w-4 shrink-0 tabular-nums">
                    {index + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {operational.length > 0 && (
          <div>
            <h3 className="text-muted text-xs font-semibold tracking-wider uppercase">
              Operational recommendations
            </h3>
            <ol className="mt-2.5 space-y-1.5 text-xs leading-5">
              {operational.map((item, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted w-4 shrink-0 tabular-nums">
                    {index + 1}.
                  </span>
                  <span className="text-muted">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
