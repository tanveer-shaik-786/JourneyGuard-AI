"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { RecoveryStatistics } from "@/types/recovery";
import { formatNumber } from "@/lib/utils";

interface RecoveryStrategyChartProps {
  statistics: RecoveryStatistics;
}

export default function RecoveryStrategyChart({
  statistics,
}: RecoveryStrategyChartProps) {
  const { strategyByFriction, candidatesByRiskLevel } = statistics;

  return (
    <section className="surface-card min-w-0 p-5">
      <div>
        <h2 className="text-sm font-semibold">
          Recovery strategies by friction category
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Session occurrences per friction category (sessions with
          multiple frictions appear in each category)
        </p>
      </div>

      {strategyByFriction.length === 0 ? (
        <div className="text-muted flex h-[230px] items-center justify-center text-xs">
          No friction-specific recovery strategies required.
        </div>
      ) : (
        <>
          <div className="mt-4 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={strategyByFriction}
                layout="vertical"
                margin={{ top: 6, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={132}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-subtle)" }}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Eligible sessions"
                  fill="var(--accent)"
                  radius={[0, 4, 4, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-divider mt-3 border-t pt-3">
            <p className="text-muted mb-2 text-[11px] font-medium uppercase">
              Eligible candidates by risk classification
            </p>
            <div className="flex flex-wrap gap-3 text-xs">
              {candidatesByRiskLevel.map((item) => (
                <div
                  key={item.riskLevel}
                  className="surface-subtle px-2.5 py-1"
                >
                  <span className="text-muted">
                    {item.riskLevel}:{" "}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatNumber(item.count)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
