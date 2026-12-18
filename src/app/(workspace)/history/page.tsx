"use client";

import AnalysisHistoryDashboard from "@/components/history/AnalysisHistoryDashboard";
import styles from "./page.module.css";

export default function HistoryPage() {
  return (
    <div className={styles.wrapper}>
      <AnalysisHistoryDashboard />
    </div>
  );
}
