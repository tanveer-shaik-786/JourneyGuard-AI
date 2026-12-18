"use client";

import { AlertCircle } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { ReportData } from "@/types/report";
import styles from "./ReportSummary.module.css";

interface ReportSummaryProps {
  report: ReportData;
}

export default function ReportSummary({ report }: ReportSummaryProps) {
  const { kpis, financialRisk, executiveSummary } = report;

  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.kpiGrid}>
        <div className={`surface-subtle ${styles.kpiBox}`}>
          <p className={styles.kpiLabel}>Sessions analyzed</p>
          <p className={styles.kpiValue}>
            {formatNumber(kpis.totalSessions)}
          </p>
          <p className={styles.kpiMeta}>
            {formatNumber(kpis.uniqueCustomers)} unique customers
          </p>
        </div>

        <div className={`surface-subtle ${styles.kpiBox}`}>
          <p className={styles.kpiLabel}>High &amp; critical risk</p>
          <p className={styles.kpiValue}>
            {formatNumber(kpis.highAndCriticalSessions)}
          </p>
          <p className={styles.kpiMeta}>
            Avg score: {kpis.averageRiskScore}/100 ({kpis.criticalRiskSessions}{" "}
            critical)
          </p>
        </div>

        <div className={`surface-subtle ${styles.kpiBox}`}>
          <p className={styles.kpiLabel}>Cart value at risk</p>
          <p className={styles.kpiValue}>
            {formatCurrency(financialRisk.probabilityWeightedExposure)}
          </p>
          <p className={styles.kpiMeta}>
            Probability-weighted ({financialRisk.exposureShareOfTotalPct}% of{" "}
            {formatCurrency(financialRisk.totalCartValue)})
          </p>
        </div>

        <div className={`surface-subtle ${styles.kpiBox}`}>
          <p className={styles.kpiLabel}>Recovery candidates</p>
          <p className={styles.kpiValue}>
            {formatNumber(kpis.recoveryCandidatesCount)}
          </p>
          <p className={styles.kpiMeta}>
            {formatCurrency(financialRisk.recoveryCandidatesCartValue)}{" "}
            associated cart value
          </p>
        </div>
      </div>

      <div className={styles.narrativeBlock}>
        <div className={styles.narrativeHeader}>
          <h4 className={styles.narrativeTitle}>
            Executive AI Summary
          </h4>
          {executiveSummary.geminiStatus === "unavailable" && (
            <span className={styles.fallbackBadge}>
              <AlertCircle size={13} /> AI Unavailable — ML preserved
            </span>
          )}
        </div>
        <p className={styles.narrativeText}>
          {executiveSummary.aiSummary}
        </p>

        {executiveSummary.recommendations.length > 0 && (
          <div className={styles.recBlock}>
            <p className={styles.recHeading}>
              Priority Business Recommendations
            </p>
            <ul className={styles.recList}>
              {executiveSummary.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
