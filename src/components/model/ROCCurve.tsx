"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { CurvePoint } from "@/types/model";
import styles from "./ROCCurve.module.css";

interface ROCCurveProps {
  title: string;
  subtitle: string;
  xLabel: string;
  yLabel: string;
  data: CurvePoint[];
}

export default function ROCCurve({
  title,
  subtitle,
  xLabel,
  yLabel,
  data,
}: ROCCurveProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.subtitle}>{subtitle}</p>

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 14, left: 0, bottom: 14 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="x"
              type="number"
              domain={[0, 1]}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              label={{
                value: xLabel,
                position: "insideBottom",
                offset: -8,
                fill: "var(--muted)",
                fontSize: 11,
              }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              label={{
                value: yLabel,
                angle: -90,
                position: "insideLeft",
                fill: "var(--muted)",
                fontSize: 11,
              }}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "6px",
                fontSize: "12px",
              }}
              formatter={(value) => [Number(value).toFixed(3), yLabel]}
              labelFormatter={(label) =>
                `${xLabel}: ${Number(label).toFixed(3)}`
              }
            />
            <Line
              type="monotone"
              dataKey="y"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
