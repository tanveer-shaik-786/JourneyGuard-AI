"use client";

import ReportsDashboard from "@/components/reports/ReportsDashboard";
import styles from "./page.module.css";

export default function ReportsPage() {
  return (
    <div className={styles.wrapper}>
      <ReportsDashboard />
    </div>
  );
}
