"use client";

import type { Customer } from "@/types/analysis";
import { organizeRecoveryStrategies } from "@/services/recovery.service";
import { formatNumber, getRiskColor } from "@/lib/utils";

interface RecoverySuggestionsProps {
  customers: Customer[];
}

const PRIORITY_SCORE_MAP = {
  Critical: 90,
  High: 70,
  Medium: 45,
  Low: 15,
} as const;

export default function RecoverySuggestions({
  customers,
}: RecoverySuggestionsProps) {
  const strategies = organizeRecoveryStrategies(customers).slice(0, 8);

  if (!strategies.length) return null;

  return (
    <section className="surface-card overflow-hidden">
      <div className="border-divider border-b px-5 py-4">
        <h2 className="text-sm font-semibold">
          Prioritized recovery strategies
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Ranked by highest risk severity and affected session volume
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Priority</th>
              <th>Recommended strategy</th>
              <th>Affected sessions</th>
              <th>Avg risk score</th>
              <th>Associated friction</th>
            </tr>
          </thead>
          <tbody>
            {strategies.map((item) => {
              const color = getRiskColor(
                PRIORITY_SCORE_MAP[item.priority]
              );

              return (
                <tr key={item.action}>
                  <td>
                    <span
                      className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        color,
                        borderColor: `${color}40`,
                        background: `${color}12`,
                      }}
                    >
                      {item.priority}
                    </span>
                  </td>
                  <td className="font-medium">{item.action}</td>
                  <td className="tabular-nums">
                    {formatNumber(item.affectedCustomers)}
                  </td>
                  <td className="tabular-nums">{item.averageRisk}/100</td>
                  <td className="text-muted">
                    {item.frictions.join(", ")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
