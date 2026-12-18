"use client";

import { AlertTriangle, GitCompare } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatReadableTimestamp } from "@/lib/report-utils";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { AnalysisHistoryEntry } from "@/services/history.service";
import type { ComparisonMetricRow, ReportComparison } from "@/types/report";
import styles from "./DatasetComparison.module.css";

interface DatasetComparisonProps {
  historyEntries: AnalysisHistoryEntry[];
  previousId: string;
  currentId: string;
  onSelectPrevious: (id: string) => void;
  onSelectCurrent: (id: string) => void;
  comparison: ReportComparison | null;
}

function formatMetricValue(
  value: number,
  unit: ComparisonMetricRow["unit"]
): string {
  if (unit === "currency") return formatCurrency(value);
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "score") return `${value}/100`;
  return formatNumber(value);
}

function formatDiff(row: ComparisonMetricRow): string {
  const sign = row.absoluteDiff > 0 ? "+" : "";
  if (row.percentagePointDiff !== null) {
    const ppSign = row.percentagePointDiff > 0 ? "+" : "";
    return `${ppSign}${row.percentagePointDiff.toFixed(1)} pp`;
  }
  if (row.unit === "currency") {
    return `${sign}${formatCurrency(row.absoluteDiff)}`;
  }
  if (row.unit === "score") {
    return `${sign}${row.absoluteDiff.toFixed(1)}`;
  }
  return `${sign}${formatNumber(row.absoluteDiff)}`;
}

export default function DatasetComparison({
  historyEntries,
  previousId,
  currentId,
  onSelectPrevious,
  onSelectCurrent,
  comparison,
}: DatasetComparisonProps) {
  if (historyEntries.length < 2) {
    return (
      <section className={`surface-card ${styles.card}`}>
        <div className={styles.header}>
          <GitCompare size={16} className={styles.icon} />
          <div>
            <h3 className={styles.title}>Historical Dataset Comparison</h3>
            <p className={styles.subtitle}>
              Run and save at least two analyses in IndexedDB history to
              compare risk rates, friction prevalence, and cart exposure
              across datasets.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.headerRow}>
        <div className={styles.header}>
          <GitCompare size={16} className={styles.icon} />
          <div>
            <h3 className={styles.title}>Historical Dataset Comparison</h3>
            <p className={styles.subtitle}>
              Size-normalized comparison across two saved IndexedDB
              snapshots.
            </p>
          </div>
        </div>

        <div className={styles.selectors}>
          <div className={styles.selectBox}>
            <label htmlFor="compare-prev" className={styles.label}>
              Previous analysis
            </label>
            <select
              id="compare-prev"
              className="enterprise-select"
              value={previousId}
              onChange={(e) => onSelectPrevious(e.target.value)}
            >
              {historyEntries.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.datasetName} ({entry.sessionCount} sessions ·{" "}
                  {formatReadableTimestamp(entry.createdAt)})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selectBox}>
            <label htmlFor="compare-curr" className={styles.label}>
              Current analysis
            </label>
            <select
              id="compare-curr"
              className="enterprise-select"
              value={currentId}
              onChange={(e) => onSelectCurrent(e.target.value)}
            >
              {historyEntries.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.datasetName} ({entry.sessionCount} sessions ·{" "}
                  {formatReadableTimestamp(entry.createdAt)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {comparison && (
        <>
          {comparison.compatibilityWarnings.length > 0 && (
            <div className={styles.warningBox}>
              <AlertTriangle size={15} className={styles.warningIcon} />
              <ul className={styles.warningList}>
                {comparison.compatibilityWarnings.map((warn, idx) => (
                  <li key={idx}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.snapshotCards}>
            <div className={`surface-subtle ${styles.snapshotCard}`}>
              <p className={styles.snapshotTag}>Previous</p>
              <p className={styles.snapshotName}>
                {comparison.previousEntry.datasetName}
              </p>
              <p className={styles.snapshotMeta}>
                {formatNumber(comparison.previousEntry.sessionCount)} sessions ·{" "}
                {formatReadableTimestamp(comparison.previousEntry.createdAt)} ·
                Model {comparison.previousEntry.mlModelVersion}
              </p>
            </div>

            <div className={`surface-subtle ${styles.snapshotCard}`}>
              <p className={styles.snapshotTag}>Current</p>
              <p className={styles.snapshotName}>
                {comparison.currentEntry.datasetName}
              </p>
              <p className={styles.snapshotMeta}>
                {formatNumber(comparison.currentEntry.sessionCount)} sessions ·{" "}
                {formatReadableTimestamp(comparison.currentEntry.createdAt)} ·
                Model {comparison.currentEntry.mlModelVersion}
              </p>
            </div>
          </div>

          <div className={styles.chartWrapper}>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={comparison.chartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="metric"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                />
                <YAxis
                  unit="%"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => `${Number(value).toFixed(1)}%`}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="previous"
                  name="Previous (%)"
                  fill="#64748b"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="current"
                  name="Current (%)"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Previous</th>
                  <th>Current</th>
                  <th>Absolute / pp Change</th>
                  <th>Relative %</th>
                </tr>
              </thead>
              <tbody>
                {comparison.metrics.map((row) => (
                  <tr key={row.id}>
                    <td>{row.label}</td>
                    <td>{formatMetricValue(row.previousValue, row.unit)}</td>
                    <td>{formatMetricValue(row.currentValue, row.unit)}</td>
                    <td>{formatDiff(row)}</td>
                    <td>
                      {row.relativePercentChange !== null
                        ? `${row.relativePercentChange > 0 ? "+" : ""}${row.relativePercentChange}%`
                        : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className={styles.disclaimer}>{comparison.disclaimer}</p>
        </>
      )}
    </section>
  );
}
