"use client";

import Link from "next/link";
import { useAnalysis } from "@/hooks/useAnalysis";
import FrictionChart from "@/components/dashboard/FrictionChart";
import FrictionBreakdown from "@/components/dashboard/FrictionBreakdown";
import RiskSegmentation from "@/components/dashboard/RiskSegmentation";
import styles from "./page.module.css";

export default function FrictionPage() {
  const { result: analysis } = useAnalysis();

  if (!analysis) {
    return (
      <section className={styles.emptyCard}>
        <h2 className={styles.emptyTitle}>
          No friction analytics available
        </h2>
        <p className={styles.emptyText}>
          Analyze a dataset first to inspect friction category
          distributions, severity, and associated cart values.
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
      <FrictionChart
        data={analysis.frictionPoints}
        geminiStatus={analysis.geminiStatus}
        geminiError={analysis.geminiError}
      />

      <FrictionBreakdown
        items={analysis.frictionBreakdown ?? []}
        geminiStatus={analysis.geminiStatus}
        geminiError={analysis.geminiError}
      />

      <RiskSegmentation
        segmentation={analysis.riskSegmentation ?? []}
        sufficiency={analysis.dataSufficiencyDistribution ?? []}
        uniqueCustomers={analysis.uniqueCustomers}
        multipleFrictionSessions={analysis.multipleFrictionSessions}
        highRiskCartValue={analysis.highRiskCartValue}
      />
    </div>
  );
}
