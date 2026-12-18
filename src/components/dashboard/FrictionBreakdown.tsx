"use client";

import type { AnalysisResult } from "@/types/analysis";
import type { FrictionBreakdownItem } from "@/types/friction";
import { formatNumber } from "@/lib/utils";

interface FrictionBreakdownProps {
  items: FrictionBreakdownItem[];
  geminiStatus?: AnalysisResult["geminiStatus"];
  geminiError?: string;
}

export default function FrictionBreakdown({
  items,
  geminiStatus,
  geminiError,
}: FrictionBreakdownProps) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="border-divider flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">
            Friction intelligence breakdown
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Percentages can exceed 100% in total when individual sessions
            exhibit multiple friction categories.
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-muted px-5 py-8 text-center text-xs">
          {geminiStatus === "unavailable"
            ? `Friction analysis unavailable. ML predictions completed successfully, but Gemini analysis could not be completed.${geminiError ? ` (${geminiError})` : ""}`
            : "No friction categories recorded in the analyzed sessions."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Friction category</th>
                <th>Affected sessions</th>
                <th>% of analyzed sessions</th>
                <th>Avg risk score</th>
                <th>High-risk sessions</th>
                <th>Suggested business improvement</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.category}>
                  <td className="font-medium">{item.label}</td>
                  <td className="tabular-nums">
                    {formatNumber(item.affectedSessions)}
                  </td>
                  <td className="tabular-nums">
                    {item.percentageOfSessions}%
                  </td>
                  <td className="tabular-nums">
                    {item.averageRiskScore}/100
                  </td>
                  <td className="tabular-nums">
                    {formatNumber(item.highRiskSessions)}
                  </td>
                  <td className="text-muted max-w-[340px] whitespace-normal text-xs leading-5">
                    {item.suggestedImprovement}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
