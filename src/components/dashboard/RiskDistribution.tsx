"use client";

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

export default function RiskDistribution({
  data,
}: RiskDistributionProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="glass min-w-0 p-6">
      <h2 className="text-lg font-semibold">
        Customer risk distribution
      </h2>
      <p className="text-muted mt-1 text-xs">
        Customer segmentation by risk level
      </p>

      <div className="relative mt-4 h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={72}
              outerRadius={100}
              paddingAngle={5}
              cornerRadius={8}
              stroke="none"
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>

            <Tooltip
              contentStyle={{
                background: "var(--background)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                color: "var(--foreground)",
              }}
              itemStyle={{
                color: "var(--foreground)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div
          className="
            pointer-events-none absolute inset-0 flex flex-col
            items-center justify-center
          "
        >
          <span className="text-3xl font-bold">
            {formatNumber(total)}
          </span>
          <span className="text-muted text-xs">CUSTOMERS</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: item.color }}
            />
            <span className="text-muted text-xs">
              {item.name}
            </span>
            <span className="ml-auto text-sm font-semibold">
              {formatNumber(item.value)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
