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
    <section className="glass min-w-0 p-6">
      <h2 className="text-lg font-semibold">
        Detected friction points
      </h2>
      <p className="text-muted mt-1 text-xs">
        Most common customer journey problems
      </p>

      <div className="mt-6 h-[290px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{
              top: 10,
              right: 10,
              left: 5,
              bottom: 10,
            }}
          >
            <defs>
              <linearGradient
                id="frictionGradient"
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#c084fc" />
              </linearGradient>
            </defs>

            <CartesianGrid
              horizontal={false}
              stroke="var(--border)"
              strokeDasharray="4 4"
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
              width={115}
              axisLine={false}
              tickLine={false}
              tick={{
                fill: "var(--muted)",
                fontSize: 10,
              }}
            />

            <Tooltip
              cursor={{
                fill: "var(--highlight)",
              }}
              contentStyle={{
                background: "var(--background)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
              }}
              itemStyle={{
                color: "var(--foreground)",
              }}
              labelStyle={{
                color: "var(--foreground)",
              }}
            />

            <Bar
              dataKey="count"
              name="Affected customers"
              fill="url(#frictionGradient)"
              radius={[0, 8, 8, 0]}
              barSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
