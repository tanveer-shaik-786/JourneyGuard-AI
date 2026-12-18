"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useRecovery } from "@/hooks/useRecovery";
import { formatNumber } from "@/lib/utils";
import AIInsights from "@/components/ai/AIInsights";
import styles from "./ReportsDashboard.module.css";

export default function ReportsDashboard() {
  const { metadata } = useDataset();
  const { result: analysis, health } = useAnalysis();
  const {
    candidates,
    exportCSV: exportRecoveryCSV,
    exportJSON: exportRecoveryJSON,
  } = useRecovery();

  function handleDownloadFullReport() {
    if (!analysis) return;

    const report = {
      project: "JourneyGuard AI",
      source: metadata?.isDemonstrationData
        ? "Synthetic / demonstration dataset"
        : "Uploaded CSV dataset",
      fileName: metadata?.fileName ?? "dataset.csv",
      mlModelVersion: analysis.mlModelVersion ?? "rf-v1.0.0-onnx",
      geminiModel: health?.model ?? "gemini",
      analysisMode: analysis.analysisMode ?? "hybrid-ml-ai",
      generatedAt: new Date().toISOString(),
      ...analysis,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "journeyguard-report.json";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!analysis) {
    return (
      <section className={styles.card}>
        <h2 className={styles.title}>Reports</h2>
        <p className={styles.subtitle}>
          Run a hybrid ML and Gemini analysis or reopen a saved run
          from History to export reports.
        </p>
        <div className="mt-4">
          <Link href="/upload" className="btn-primary">
            Go to Upload &amp; Analyze
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className={styles.wrapper}>
      <section className={styles.card}>
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.title}>
              Customer journey analysis report
            </h2>
            <p className={styles.subtitle}>
              {metadata?.fileName ?? "Active analysis"} · Model{" "}
              {analysis.mlModelVersion ?? "rf-v1.0.0-onnx"}
            </p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className="btn-secondary"
              disabled={!candidates.length}
              onClick={exportRecoveryCSV}
            >
              <Download size={14} /> Recovery CSV
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!candidates.length}
              onClick={exportRecoveryJSON}
            >
              <Download size={14} /> Recovery JSON
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleDownloadFullReport}
            >
              <Download size={14} /> Full Analysis JSON
            </button>
          </div>
        </div>

        <div className={styles.metricsGrid}>
          <div>
            <p className={styles.metricLabel}>Analyzed sessions</p>
            <p className={styles.metricValue}>
              {formatNumber(analysis.totalCustomers)}
            </p>
          </div>
          <div>
            <p className={styles.metricLabel}>Average risk score</p>
            <p className={styles.metricValue}>
              {analysis.averageRisk}/100
            </p>
          </div>
          <div>
            <p className={styles.metricLabel}>High-risk sessions</p>
            <p className={styles.metricValue}>
              {formatNumber(analysis.highRiskCustomers)}
            </p>
          </div>
          <div>
            <p className={styles.metricLabel}>Recovery candidates</p>
            <p className={styles.metricValue}>
              {formatNumber(candidates.length)}
            </p>
          </div>
        </div>
      </section>

      <p className={styles.phaseNotice}>
        Advanced PDF export formatting and multi-dataset comparison
        reports are scheduled for Phase 7.
      </p>

      <AIInsights
        summary={analysis.summary}
        recommendations={analysis.recommendations}
        frictionPoints={analysis.frictionPoints}
        keyFindings={analysis.keyFindings}
        rootCauses={analysis.rootCauses}
        businessImprovements={analysis.businessImprovements}
        shortTermActions={analysis.shortTermActions}
        longTermImprovements={analysis.longTermImprovements}
        operationalRecommendations={analysis.operationalRecommendations}
        isIncomplete={analysis.isIncomplete}
        summaryError={analysis.summaryError}
      />
    </div>
  );
}
