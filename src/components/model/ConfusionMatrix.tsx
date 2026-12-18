"use client";

import { formatNumber } from "@/lib/utils";
import styles from "./ConfusionMatrix.module.css";

interface ConfusionMatrixProps {
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
  truePositive: number;
  testSessions: number;
  trainAbandonmentRate: number;
  testAbandonmentRate: number;
}

export default function ConfusionMatrix({
  trueNegative,
  falsePositive,
  falseNegative,
  truePositive,
  testSessions,
  trainAbandonmentRate,
  testAbandonmentRate,
}: ConfusionMatrixProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>
        Confusion Matrix ({formatNumber(testSessions)} Test Sessions)
      </h2>
      <p className={styles.subtitle}>
        Actual vs. predicted binary abandonment outcome on held-out
        customers.
      </p>

      <div className={styles.grid}>
        <div />
        <div className={styles.colHeader}>Pred: Completed (0)</div>
        <div className={styles.colHeader}>Pred: Abandoned (1)</div>

        <div className={styles.rowHeader}>Actual: Completed (0)</div>
        <div className={styles.cell}>
          <div className={styles.cellValue}>
            {formatNumber(trueNegative)}
          </div>
          <div className={styles.cellLabel}>True Negative</div>
        </div>
        <div className={styles.cell}>
          <div className={styles.cellValue}>
            {formatNumber(falsePositive)}
          </div>
          <div className={styles.cellLabel}>False Positive</div>
        </div>

        <div className={styles.rowHeader}>Actual: Abandoned (1)</div>
        <div className={styles.cell}>
          <div className={styles.cellValue}>
            {formatNumber(falseNegative)}
          </div>
          <div className={styles.cellLabel}>False Negative</div>
        </div>
        <div className={`${styles.cell} ${styles.cellDark}`}>
          <div className={styles.cellValue}>
            {formatNumber(truePositive)}
          </div>
          <div className={styles.cellLabel}>True Positive</div>
        </div>
      </div>

      <div className={styles.ratesRow}>
        <div className={styles.rateBox}>
          <p className={styles.rateLabel}>Train Abandonment Rate</p>
          <p className={styles.rateValue}>
            {(trainAbandonmentRate * 100).toFixed(2)}%
          </p>
        </div>
        <div className={styles.rateBox}>
          <p className={styles.rateLabel}>Test Abandonment Rate</p>
          <p className={styles.rateValue}>
            {(testAbandonmentRate * 100).toFixed(2)}%
          </p>
        </div>
      </div>
    </section>
  );
}
