"use client";

import Link from "next/link";
import { useAnalysis } from "@/hooks/useAnalysis";
import AIInsights from "@/components/ai/AIInsights";
import styles from "./page.module.css";

export default function InsightsPage() {
  const { result: analysis } = useAnalysis();

  if (!analysis) {
    return (
      <section className={styles.emptyCard}>
        <h2 className={styles.emptyTitle}>
          No AI insights available
        </h2>
        <p className={styles.emptyText}>
          Run a hybrid ML and Gemini analysis to view executive
          summaries, key findings, root causes, and business
          recommendations.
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
      {analysis.geminiStatus && analysis.geminiStatus !== "completed" && (
        <div className={styles.warnBox}>
          Gemini AI status: {analysis.geminiStatus}.{" "}
          {analysis.geminiError ??
            "ML abandonment predictions remain available across the workspace."}
        </div>
      )}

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
