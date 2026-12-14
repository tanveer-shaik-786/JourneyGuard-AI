"use client";

import type {
  DataSufficiencyDistributionItem,
  RiskSegmentationItem,
} from "@/types/analysis";
import { getRiskClassificationColor } from "@/lib/risk";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface RiskSegmentationProps {
  segmentation: RiskSegmentationItem[];
  sufficiency: DataSufficiencyDistributionItem[];
  uniqueCustomers?: number;
  multipleFrictionSessions?: number;
  highRiskCartValue?: number;
}

export default function RiskSegmentation({
  segmentation,
  sufficiency,
  uniqueCustomers = 0,
  multipleFrictionSessions = 0,
  highRiskCartValue = 0,
}: RiskSegmentationProps) {
  return (
    <div className="dashboard-grid">
      <section className="surface-card overflow-hidden">
        <div className="border-divider border-b px-5 py-4">
          <h2 className="text-sm font-semibold">
            Customer risk segmentation
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Associated cart values reflect non-null session totals and do
            not represent confirmed revenue loss.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Risk classification</th>
                <th>Sessions</th>
                <th>Share</th>
                <th>Associated cart value</th>
              </tr>
            </thead>
            <tbody>
              {segmentation.map((item) => {
                const color = getRiskClassificationColor(
                  item.classification
                );
                return (
                  <tr key={item.classification}>
                    <td>
                      <span
                        className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          color,
                          borderColor: `${color}40`,
                          background: `${color}12`,
                        }}
                      >
                        {item.classification}
                      </span>
                    </td>
                    <td className="tabular-nums font-medium">
                      {formatNumber(item.sessions)}
                    </td>
                    <td className="text-muted tabular-nums">
                      {item.percentage}%
                    </td>
                    <td className="tabular-nums">
                      {formatCurrency(item.associatedCartValue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface-card flex flex-col justify-between p-5">
        <div>
          <h2 className="text-sm font-semibold">
            Session coverage & data sufficiency
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Quality of behavioral signals available across analyzed
            sessions
          </p>

          <div className="border-divider mt-4 grid grid-cols-3 divide-x border-y py-3">
            <div className="pr-3">
              <p className="text-muted text-[11px]">
                Unique customers
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums">
                {formatNumber(uniqueCustomers)}
              </p>
            </div>
            <div className="px-3">
              <p className="text-muted text-[11px]">
                Multi-friction sessions
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums">
                {formatNumber(multipleFrictionSessions)}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-muted text-[11px]">
                High-risk cart value
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums">
                {formatCurrency(highRiskCartValue)}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {sufficiency.map((item) => (
              <div key={item.level} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span>{item.level} signals</span>
                  <span className="text-muted tabular-nums">
                    {formatNumber(item.sessions)} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--track)]">
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-muted mt-4 text-[11px] leading-4">
          High-risk cart value is summed once per session scoring 60+
          and never double-counted across overlapping friction points.
        </p>
      </section>
    </div>
  );
}
