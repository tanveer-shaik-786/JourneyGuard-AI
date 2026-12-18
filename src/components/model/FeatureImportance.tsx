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
import type { FeatureImportanceItem } from "@/types/model";
import styles from "./FeatureImportance.module.css";

interface FeatureImportanceProps {
  features: FeatureImportanceItem[];
}

function formatFeatureName(name: string): string {
  return name
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function FeatureImportance({
  features,
}: FeatureImportanceProps) {
  const chartData = features.map((item) => ({
    label: formatFeatureName(item.feature),
    percentage: item.percentage,
  }));

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Feature Importance</h2>
      <p className={styles.subtitle}>
        Relative Gini importance across the {features.length} numerical
        behavioral features (%).
      </p>

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <XAxis
              type="number"
              unit="%"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={136}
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
              formatter={(value) => [`${value}%`, "Importance"]}
            />
            <Bar
              dataKey="percentage"
              fill="var(--primary)"
              radius={[0, 3, 3, 0]}
              barSize={14}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
