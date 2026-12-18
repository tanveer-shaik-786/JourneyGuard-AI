"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  fetchModelMetadata,
  fetchModelMetrics,
} from "@/services/ml.service";
import type {
  ModelMetadataResponse,
  ModelMetricsResponse,
} from "@/types/model";
import { formatNumber } from "@/lib/utils";
import ModelMetricCard from "./ModelMetricCard";
import ConfusionMatrix from "./ConfusionMatrix";
import FeatureImportance from "./FeatureImportance";
import ROCCurve from "./ROCCurve";
import ModelParameters from "./ModelParameters";
import FeatureSchema from "./FeatureSchema";
import styles from "./ModelDashboard.module.css";

export default function ModelDashboard() {
  const [metricsData, setMetricsData] =
    useState<ModelMetricsResponse | null>(null);
  const [metadata, setMetadata] =
    useState<ModelMetadataResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([fetchModelMetrics(), fetchModelMetadata()])
      .then(([metricsRes, metaRes]) => {
        if (!active) return;
        setMetricsData(metricsRes);
        setMetadata(metaRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load ML model evaluation data."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className={styles.loadingBox}>
        Loading ML model evaluation metrics and ONNX metadata...
      </div>
    );
  }

  if (error || !metricsData || !metadata) {
    return (
      <div role="alert" className={styles.errorBox}>
        {error ?? "Model evaluation artifacts are unavailable."}
      </div>
    );
  }

  const { evaluation, featureImportance } = metricsData;
  const { metrics, confusionMatrix, split } = evaluation;

  return (
    <div className={styles.wrapper}>
      <div className={styles.notice}>
        <AlertTriangle size={15} className="mt-0.5 shrink-0" />
        <span>{evaluation.syntheticNotice}</span>
      </div>

      {/* FOUR PRIMARY KPI CARDS */}
      <div className={styles.kpiGrid}>
        <ModelMetricCard
          label="Test Accuracy"
          value={`${(metrics.accuracy * 100).toFixed(2)}%`}
          subtitle={`Majority baseline: ${(metrics.baselineAccuracy * 100).toFixed(2)}%`}
        />
        <ModelMetricCard
          label="ROC-AUC Score"
          value={`${(metrics.rocAuc * 100).toFixed(2)}%`}
          subtitle="Holdout ranking discrimination"
        />
        <ModelMetricCard
          label="F1-Score"
          value={`${(metrics.f1Score * 100).toFixed(2)}%`}
          subtitle={`Precision ${(metrics.precision * 100).toFixed(2)}% · Recall ${(metrics.recall * 100).toFixed(2)}%`}
        />
        <ModelMetricCard
          label="Group-Aware Split"
          value={`${formatNumber(split.trainSessions)} / ${formatNumber(split.testSessions)}`}
          subtitle={`Train / Test across ${formatNumber(split.uniqueCustomersTotal)} customers`}
        />
      </div>

      {/* CONFUSION MATRIX & FEATURE IMPORTANCE */}
      <div className={styles.twoColGrid}>
        <ConfusionMatrix
          trueNegative={confusionMatrix.trueNegative}
          falsePositive={confusionMatrix.falsePositive}
          falseNegative={confusionMatrix.falseNegative}
          truePositive={confusionMatrix.truePositive}
          testSessions={split.testSessions}
          trainAbandonmentRate={split.trainAbandonmentRate}
          testAbandonmentRate={split.testAbandonmentRate}
        />

        <FeatureImportance features={featureImportance} />
      </div>

      {/* ROC CURVE & PRECISION-RECALL CURVE */}
      <div className={styles.twoColGrid}>
        <ROCCurve
          title="ROC Curve"
          subtitle={`True Positive Rate vs. False Positive Rate (AUC ${(metrics.rocAuc * 100).toFixed(2)}%)`}
          xLabel="False Positive Rate"
          yLabel="True Positive Rate"
          data={evaluation.rocCurve}
        />

        <ROCCurve
          title="Precision-Recall Curve"
          subtitle="Precision vs. Recall across probability thresholds"
          xLabel="Recall"
          yLabel="Precision"
          data={evaluation.precisionRecallCurve}
        />
      </div>

      {/* PIPELINE HYPERPARAMETERS & FEATURE SCHEMA */}
      <div className={styles.twoColGrid}>
        <ModelParameters
          algorithm={evaluation.algorithm}
          modelVersion={evaluation.modelVersion}
          preprocessing={evaluation.preprocessing}
          hyperparameters={evaluation.hyperparameters}
          runtime={metadata.runtime}
        />

        <FeatureSchema schema={metadata.schema} />
      </div>
    </div>
  );
}
