"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { RevenueRiskSummary } from "@/types/report";
import styles from "./RevenueRisk.module.css";

interface RevenueRiskProps {
  financialRisk: RevenueRiskSummary;
}

export default function RevenueRisk({ financialRisk }: RevenueRiskProps) {
  const [sampleCartValue, setSampleCartValue] = useState<number>(
    financialRisk.averageCartValue > 0
      ? financialRisk.averageCartValue
      : 4500
  );
  const [sampleProbabilityPct, setSampleProbabilityPct] =
    useState<number>(85);

  const interactiveExposure = Math.round(
    Math.max(0, sampleCartValue) * (sampleProbabilityPct / 100)
  );

  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.headerRow}>
        <div>
          <h3 className={styles.title}>
            Financial Risk Analytics (Estimated Cart Value Exposure)
          </h3>
          <p className={styles.subtitle}>
            Probability-weighted exposure{" "}
            <code>E = sum(V_i * P_i)</code> using ML abandonment
            probabilities.
          </p>
        </div>

        <span className={styles.coverageBadge}>
          ML probability coverage:{" "}
          {financialRisk.predictionCoveragePct.toFixed(1)}% (
          {formatNumber(financialRisk.predictedSessionCount)}/
          {formatNumber(financialRisk.totalSessions)})
        </span>
      </div>

      <div className={styles.metricsGrid}>
        <div className={`surface-subtle ${styles.metricItem}`}>
          <p className={styles.metricLabel}>Total cart value</p>
          <p className={styles.metricValue}>
            {formatCurrency(financialRisk.totalCartValue)}
          </p>
          <p className={styles.metricNote}>
            Avg: {formatCurrency(financialRisk.averageCartValue)} (
            {formatNumber(financialRisk.validCartValueCount)} valid)
          </p>
        </div>

        <div className={`surface-subtle ${styles.metricItem}`}>
          <p className={styles.metricLabel}>
            High &amp; critical risk cart value
          </p>
          <p className={styles.metricValue}>
            {formatCurrency(financialRisk.highAndCriticalCartValue)}
          </p>
          <p className={styles.metricNote}>
            High: {formatCurrency(financialRisk.highRiskCartValue)} ·
            Critical: {formatCurrency(financialRisk.criticalRiskCartValue)}
          </p>
        </div>

        <div className={`surface-subtle ${styles.metricItem}`}>
          <p className={styles.metricLabel}>
            Probability-weighted exposure
          </p>
          <p className={`${styles.metricValue} ${styles.exposureValue}`}>
            {formatCurrency(financialRisk.probabilityWeightedExposure)}
          </p>
          <p className={styles.metricNote}>
            {financialRisk.exposureShareOfTotalPct}% of total cart value
          </p>
        </div>

        <div className={`surface-subtle ${styles.metricItem}`}>
          <p className={styles.metricLabel}>
            Recovery candidates cart value
          </p>
          <p className={styles.metricValue}>
            {formatCurrency(financialRisk.recoveryCandidatesCartValue)}
          </p>
          <p className={styles.metricNote}>
            Not confirmed recovered revenue
          </p>
        </div>
      </div>

      <div className={`surface-subtle ${styles.calculatorBox}`}>
        <div className={styles.calcHeader}>
          <Calculator size={15} className={styles.calcIcon} />
          <span className={styles.calcTitle}>
            Interactive Cart Value Exposure Calculator
          </span>
        </div>

        <div className={styles.calcGrid}>
          <div>
            <label htmlFor="calc-cart-input" className={styles.calcLabel}>
              Customer cart value (INR)
            </label>
            <input
              id="calc-cart-input"
              type="number"
              min={0}
              step={100}
              className="enterprise-input"
              value={sampleCartValue}
              onChange={(e) =>
                setSampleCartValue(
                  Math.max(0, Number(e.target.value) || 0)
                )
              }
            />
          </div>

          <div>
            <label htmlFor="calc-prob-range" className={styles.calcLabel}>
              ML abandonment probability ({sampleProbabilityPct}%)
            </label>
            <input
              id="calc-prob-range"
              type="range"
              min={0}
              max={100}
              value={sampleProbabilityPct}
              onChange={(e) =>
                setSampleProbabilityPct(Number(e.target.value))
              }
              className={styles.rangeInput}
            />
          </div>

          <div className={styles.calcResult}>
            <span className={styles.calcLabel}>
              Estimated cart value exposure
            </span>
            <span className={styles.calcResultValue}>
              {formatCurrency(interactiveExposure)}
            </span>
          </div>
        </div>
      </div>

      <p className={styles.disclaimer}>{financialRisk.disclaimer}</p>
    </section>
  );
}
