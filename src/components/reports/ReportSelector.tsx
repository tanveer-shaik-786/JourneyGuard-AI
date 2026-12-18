"use client";

import { FileText } from "lucide-react";
import { REPORT_TEMPLATES } from "@/lib/report-templates";
import { formatReadableTimestamp } from "@/lib/report-utils";
import type { AnalysisHistoryEntry } from "@/services/history.service";
import type { ReportType } from "@/types/report";
import styles from "./ReportSelector.module.css";

interface ReportSelectorProps {
  hasActiveAnalysis: boolean;
  activeDatasetName: string;
  historyEntries: AnalysisHistoryEntry[];
  selectedSourceId: string;
  onSelectSource: (id: string) => void;
  selectedReportType: ReportType;
  onSelectReportType: (type: ReportType) => void;
}

const REPORT_TYPE_ORDER: ReportType[] = [
  "executive_summary",
  "customer_risk",
  "friction_analysis",
  "recovery_strategy",
  "ml_evaluation",
  "complete_intelligence",
];

export default function ReportSelector({
  hasActiveAnalysis,
  activeDatasetName,
  historyEntries,
  selectedSourceId,
  onSelectSource,
  selectedReportType,
  onSelectReportType,
}: ReportSelectorProps) {
  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.headerRow}>
        <div>
          <h3 className={styles.sectionTitle}>
            1. Analysis Snapshot &amp; Report Type
          </h3>
          <p className={styles.sectionSubtitle}>
            Select an active or saved IndexedDB analysis snapshot and
            choose a report format.
          </p>
        </div>

        <div className={styles.sourceField}>
          <label
            htmlFor="report-source-select"
            className={styles.label}
          >
            Analysis snapshot
          </label>
          <select
            id="report-source-select"
            className="enterprise-select"
            value={selectedSourceId}
            onChange={(e) => onSelectSource(e.target.value)}
          >
            {hasActiveAnalysis && (
              <option value="active">
                Active session ({activeDatasetName})
              </option>
            )}
            {historyEntries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.datasetName} — {entry.sessionCount} sessions (
                {formatReadableTimestamp(entry.createdAt)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.templateGrid}>
        {REPORT_TYPE_ORDER.map((type) => {
          const tpl = REPORT_TEMPLATES[type];
          const active = selectedReportType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => onSelectReportType(type)}
              className={`${styles.templateCard} ${
                active ? styles.templateCardActive : ""
              }`}
              aria-pressed={active}
            >
              <div className={styles.templateTop}>
                <FileText size={15} className={styles.templateIcon} />
                <span className={styles.templateTitle}>
                  {tpl.shortLabel}
                </span>
              </div>
              <p className={styles.templateDescription}>
                {tpl.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
