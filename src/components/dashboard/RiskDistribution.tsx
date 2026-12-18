"use client";

import { memo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { RiskDistribution as RiskData } from "@/types/analysis";
import { formatNumber } from "@/lib/utils";

interface RiskDistributionProps {
  data: RiskData[];
}

function RiskDistribution({
  data,
}: RiskDistributionProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="surface-card min-w-0 p-5">
      <div>
        <h2 className="text-sm font-semibold">
          Customer risk distribution
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Session segmentation by estimated risk tier
        </p>
      </div>

      {total === 0 ? (
        <div className="text-muted flex h-[240px] items-center justify-center text-xs">
          No risk distribution data available.
        </div>
      ) : (
        <>
          <div className="relative mt-3 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={66}
                  outerRadius={92}
                  paddingAngle={2}
                  stroke="none"
                >
                  {data.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "var(--foreground)",
                  }}
                  itemStyle={{
                    color: "var(--foreground)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums">
                {formatNumber(total)}
              </span>
              <span className="text-muted text-[11px] font-medium uppercase">
                Sessions
              </span>
            </div>
          </div>

          <div className="border-divider mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t pt-3">
            {data.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2 text-xs"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ background: item.color }}
                />
                <span className="text-muted">{item.name}</span>
                <span className="ml-auto font-semibold tabular-nums">
                  {formatNumber(item.value)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default memo(RiskDistribution);
