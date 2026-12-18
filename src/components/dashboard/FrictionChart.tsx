"use client";

import { memo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { AnalysisResult, FrictionPoint } from "@/types/analysis";

interface FrictionChartProps {
  data: FrictionPoint[];
  geminiStatus?: AnalysisResult["geminiStatus"];
  geminiError?: string;
}

function FrictionChart({
  data,
  geminiStatus,
  geminiError,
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
        <div className="text-muted flex h-[260px] flex-col items-center justify-center gap-1.5 px-4 text-center text-xs">
          {geminiStatus === "unavailable" ? (
            <>
              <p className="font-medium text-amber-600 dark:text-amber-400">
                Friction analysis unavailable. ML predictions completed
                successfully, but Gemini analysis could not be completed.
              </p>
              {geminiError && (
                <p className="max-w-md opacity-90">{geminiError}</p>
              )}
            </>
          ) : (
            <p>
              No major friction categories detected in the analyzed sessions.
            </p>
          )}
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

export default memo(FrictionChart);
