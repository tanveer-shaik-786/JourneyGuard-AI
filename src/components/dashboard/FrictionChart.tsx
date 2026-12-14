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
import type { FrictionPoint } from "@/types/analysis";

interface FrictionChartProps {
  data: FrictionPoint[];
}

export default function FrictionChart({
  data,
}: FrictionChartProps) {
  return (
    <section className="surface-card min-w-0 p-5">
      <div>
        <h2 className="text-sm font-semibold">
          Detected friction points
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          Frequency of journey friction categories across sessions
        </p>
      </div>

      {data.length === 0 ? (
        <div className="text-muted flex h-[260px] items-center justify-center text-xs">
          No major friction categories detected in the analyzed sessions.
        </div>
      ) : (
        <div className="mt-4 h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{
                top: 6,
                right: 16,
                left: 8,
                bottom: 6,
              }}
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
                tick={{
                  fill: "var(--muted)",
                  fontSize: 11,
                }}
              />

              <YAxis
                type="category"
                dataKey="name"
                width={132}
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "var(--muted)",
                  fontSize: 11,
                }}
              />

              <Tooltip
                cursor={{
                  fill: "var(--surface-subtle)",
                }}
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
                itemStyle={{
                  color: "var(--foreground)",
                }}
                labelStyle={{
                  color: "var(--foreground)",
                  fontWeight: 600,
                }}
              />

              <Bar
                dataKey="count"
                name="Affected sessions"
                fill="var(--accent)"
                radius={[0, 4, 4, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
