"use client";

import Link from "next/link";
import { useAnalysis } from "@/hooks/useAnalysis";
import RecoveryDashboard from "@/components/recovery/RecoveryDashboard";
import styles from "./page.module.css";

export default function RecoveryPage() {
  const { result: analysis } = useAnalysis();

  if (!analysis) {
    return (
      <section className={styles.emptyCard}>
        <h2 className={styles.emptyTitle}>
          No recovery plan generated
        </h2>
        <p className={styles.emptyText}>
          Analyze a customer journey dataset to compute recovery
          eligibility, priority scores, and action workflows.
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
      <RecoveryDashboard analysis={analysis} />
    </div>
  );
}
