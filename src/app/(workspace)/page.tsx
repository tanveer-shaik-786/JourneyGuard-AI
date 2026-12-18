"use client";

import Link from "next/link";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useRecovery } from "@/hooks/useRecovery";
import { formatCurrency, formatNumber } from "@/lib/utils";
import StatCard from "@/components/dashboard/StatCard";
import RiskDistribution from "@/components/dashboard/RiskDistribution";
import FrictionChart from "@/components/dashboard/FrictionChart";
import styles from "./page.module.css";

export default function OverviewPage() {
  const {
    result: analysis,
    canRetryFailedBatches,
    retryFailedBatches,
    status,
  } = useAnalysis();
  const { statistics: recoveryStats } = useRecovery();

  if (!analysis) {
    return (
      <div className={styles.wrapper}>
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>
            Welcome to JourneyGuard AI
          </h2>
          <p className={styles.emptyText}>
            Upload a customer journey CSV or generate synthetic
            behavioral data to run hybrid ONNX abandonment predictions
            and Gemini AI friction analysis.
          </p>
          <div className={styles.linkRow}>
            <Link href="/upload" className="btn-primary">
              Upload &amp; Analyze
            </Link>
            <Link href="/model" className="btn-secondary">
              ML Model Performance
            </Link>
            <Link href="/history" className="btn-secondary">
              Analysis History
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {analysis.geminiStatus && analysis.geminiStatus !== "completed" && (
        <div className={styles.noticeBanner}>
          <span>
            ML predictions completed ({analysis.mlModelVersion ?? "ONNX"}),
            but Gemini AI explanations are {analysis.geminiStatus}.{" "}
            {analysis.geminiError ?? ""}
          </span>
          {canRetryFailedBatches && (
            <button
              type="button"
              className="btn-secondary ml-3"
              disabled={status === "analyzing" || status === "summarizing"}
              onClick={() => void retryFailedBatches()}
            >
              Retry Failed Batches
            </button>
          )}
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Analyzed sessions"
          value={formatNumber(analysis.totalCustomers)}
          description={`${formatNumber(analysis.uniqueCustomers ?? analysis.totalCustomers)} unique customer(s)`}
          accentColor="#2563eb"
        />
        <StatCard
          title="Average ML risk score"
          value={`${analysis.averageRisk}/100`}
          description={`Model ${analysis.mlModelVersion ?? "rf-v1.0.0-onnx"}`}
          accentColor="#d97706"
        />
        <StatCard
          title="High & critical risk"
          value={formatNumber(analysis.highRiskCustomers)}
          description="Sessions scoring 60 or above"
          accentColor="#dc2626"
        />
        <StatCard
          title="Recovery opportunities"
          value={formatNumber(recoveryStats.totalCandidates)}
          description={`${formatNumber(recoveryStats.urgentInterventions)} urgent · ${formatCurrency(recoveryStats.associatedCartValue)} cart value`}
          accentColor="#059669"
        />
      </div>

      <div className="dashboard-grid">
        <RiskDistribution data={analysis.riskDistribution} />
        <FrictionChart
          data={analysis.frictionPoints}
          geminiStatus={analysis.geminiStatus}
          geminiError={analysis.geminiError}
        />
      </div>

      <div className={styles.quickLinksGrid}>
        <Link href="/journeys" className={styles.quickCard}>
          <div>
            <h3 className={styles.quickTitle}>Customer Journeys</h3>
            <p className={styles.quickDesc}>
              Inspect session-level ML abandonment probabilities, risk
              meters, and behavioral evidence.
            </p>
          </div>
          <span className={styles.quickAction}>
            Inspect sessions &rarr;
          </span>
        </Link>

        <Link href="/friction" className={styles.quickCard}>
          <div>
            <h3 className={styles.quickTitle}>Friction Analytics</h3>
            <p className={styles.quickDesc}>
              Explore overlapping friction categories, severities, and
              associated cart values.
            </p>
          </div>
          <span className={styles.quickAction}>
            View friction breakdown &rarr;
          </span>
        </Link>

        <Link href="/recovery" className={styles.quickCard}>
          <div>
            <h3 className={styles.quickTitle}>Recovery Center</h3>
            <p className={styles.quickDesc}>
              Review prioritized interventions, manage action statuses,
              and export recovery plans.
            </p>
          </div>
          <span className={styles.quickAction}>
            Open recovery center &rarr;
          </span>
        </Link>
      </div>
    </div>
  );
}
