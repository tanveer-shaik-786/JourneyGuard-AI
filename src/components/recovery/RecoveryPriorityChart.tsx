"use client";

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { RecoveryStatistics } from "@/types/recovery";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface RecoveryPriorityChartProps {
  statistics: RecoveryStatistics;
}

export default function RecoveryPriorityChart({
  statistics,
}: RecoveryPriorityChartProps) {
  const { priorityDistribution, cartValueByPriority } = statistics;

  return (
    <section className="surface-card min-w-0 p-5">
      <div>
        <h2 className="text-sm font-semibold">
          Recovery priority distribution
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Session-level priority tiers (P = 0.6R + 0.25V + 0.15E)
        </p>
      </div>

      {statistics.totalCandidates === 0 ? (
        <div className="text-muted flex h-[230px] items-center justify-center text-xs">
          No eligible recovery candidates in the current analysis.
        </div>
      ) : (
        <>
          <div className="mt-4 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityDistribution}
                margin={{ top: 6, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="priority"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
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
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                >
                  {priorityDistribution.map((entry) => (
                    <Cell key={entry.priority} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-divider mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t pt-3">
            {cartValueByPriority.map((item) => (
              <div
                key={item.priority}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-muted">
                  {item.priority} cart value
                </span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(item.cartValue)}
                </span>
              </div>
            ))}
          </div>

          <p className="text-muted mt-2 text-[11px]">
            Cart values are summed once per eligible session (
            {formatNumber(statistics.totalCandidates)} sessions).
          </p>
        </>
      )}
    </section>
  );
}
