"use client";

import Link from "next/link";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import CSVUploader from "@/components/upload/CSVUploader";
import SyntheticDataGenerator from "@/components/upload/SyntheticDataGenerator";
import DatasetStatus from "@/components/upload/DatasetStatus";
import DatasetPreview from "@/components/upload/DatasetPreview";
import AnalysisProgress from "@/components/ai/AnalysisProgress";
import AnalysisError from "@/components/ai/AnalysisError";
import styles from "./page.module.css";

export default function UploadPage() {
  const { records, metadata } = useDataset();
  const {
    status,
    phaseLabel,
    progress,
    result,
    error,
    canRetryFailedBatches,
    startAnalysis,
    retryFailedBatches,
    cancelAnalysis,
    resetAnalysis,
  } = useAnalysis();

  const isRunning =
    status === "analyzing" || status === "summarizing";

  function handleRun() {
    if (!records.length) return;
    void startAnalysis(
      records,
      metadata?.isDemonstrationData ?? false,
      metadata
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.grid}>
        <CSVUploader />
        <SyntheticDataGenerator />
      </div>

      {records.length > 0 && (
        <>
          <DatasetStatus />
          <DatasetPreview />
        </>
      )}

      {isRunning && (
        <div className="space-y-2">
          <p className="text-muted text-xs">{phaseLabel}</p>
          <AnalysisProgress
            status={status}
            progress={progress}
            onCancel={cancelAnalysis}
          />
        </div>
      )}

      {status === "error" && error && (
        <AnalysisError
          message={error}
          onRetry={handleRun}
          onReset={resetAnalysis}
        />
      )}

      {result && !isRunning && (
        <section className={styles.banner}>
          <div>
            <h2 className={styles.bannerTitle}>
              Analysis complete ({result.totalCustomers} sessions)
            </h2>
            <p className={styles.bannerSub}>
              ML model: {result.mlModelVersion ?? "rf-v1.0.0-onnx"} ·
              Gemini AI:{" "}
              {result.geminiStatus === "completed"
                ? "Completed"
                : result.geminiStatus === "partial"
                  ? "Partial"
                  : "Unavailable (ML results preserved)"}
            </p>
          </div>

          <div className={styles.actions}>
            {canRetryFailedBatches && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => void retryFailedBatches()}
              >
                Retry Failed Batches
              </button>
            )}
            <Link href="/" className="btn-secondary">
              Overview Dashboard
            </Link>
            <Link href="/journeys" className="btn-primary">
              Inspect Customer Journeys
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
