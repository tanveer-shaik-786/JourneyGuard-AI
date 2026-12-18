"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AnalysisResult } from "@/types/analysis";
import type {
  AnalysisProgressState,
  AnalysisStatus,
  HealthStatus,
} from "@/types/ai";
import type {
  CustomerJourneyRecord,
  DatasetMetadata,
} from "@/types/dataset";
import {
  analyzeDataset,
  retryFailedGeminiBatches,
} from "@/services/analysis.service";
import {
  saveAnalysisSnapshot,
  type AnalysisHistoryEntry,
} from "@/services/history.service";

const INITIAL_PROGRESS: AnalysisProgressState = {
  totalRecords: 0,
  processedRecords: 0,
  completedBatches: 0,
  totalBatches: 0,
  failedBatches: 0,
  currentBatch: 0,
  percentage: 0,
  missingSessions: [],
  duplicateSessions: [],
  unexpectedSessions: [],
};

function buildDatasetFingerprint(
  records: CustomerJourneyRecord[],
  isDemoData: boolean
): string {
  const first = records[0]?.session_id ?? "";
  const last = records[records.length - 1]?.session_id ?? "";
  const cartSum = records.reduce((sum, r) => sum + (r.cart_value ?? 0), 0);
  return `${records.length}:${first}:${last}:${Math.round(cartSum)}:${isDemoData ? 1 : 0}`;
}

export interface AnalysisContextValue {
  status: AnalysisStatus;
  phaseLabel: string;
  progress: AnalysisProgressState;
  result: AnalysisResult | null;
  error: string | null;
  health: HealthStatus | null;
  activeHistoryId: string | null;
  canRetryFailedBatches: boolean;
  startAnalysis: (
    records: CustomerJourneyRecord[],
    isDemoData?: boolean,
    datasetMeta?: DatasetMetadata | null,
    forceRerun?: boolean
  ) => Promise<void>;
  retryFailedBatches: () => Promise<void>;
  cancelAnalysis: () => void;
  resetAnalysis: () => void;
  loadHistoryEntry: (entry: AnalysisHistoryEntry) => void;
  refreshHealth: () => Promise<HealthStatus | null>;
}

export const AnalysisContext =
  createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [phaseLabel, setPhaseLabel] = useState("Idle");
  const [progress, setProgress] =
    useState<AnalysisProgressState>(INITIAL_PROGRESS);
  const [result, setResult] = useState<AnalysisResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(
    null
  );
  const [activeHistoryId, setActiveHistoryId] = useState<
    string | null
  >(null);
  const [hasRecoverableRecords, setHasRecoverableRecords] =
    useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastRecordsRef = useRef<CustomerJourneyRecord[]>([]);
  const lastMetaRef = useRef<{
    isDemoData: boolean;
    datasetMeta?: DatasetMetadata | null;
  }>({ isDemoData: false, datasetMeta: null });
  const sessionCacheRef = useRef<
    Map<string, { result: AnalysisResult; historyId: string | null }>
  >(new Map());

  const refreshHealth =
    useCallback(async (): Promise<HealthStatus | null> => {
      try {
        const response = await fetch("/api/health?refresh=1");
        if (!response.ok) return null;
        const data = (await response.json()) as HealthStatus;
        setHealth(data);
        return data;
      } catch {
        return null;
      }
    }, []);

  useEffect(() => {
    let active = true;

    fetch("/api/health?verify=1")
      .then((response) =>
        response.ok ? (response.json() as Promise<HealthStatus>) : null
      )
      .then((data) => {
        if (active && data) {
          setHealth(data);
        }
      })
      .catch(() => {
        // Ignore initial health check errors
      });

    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const cancelAnalysis = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStatus("cancelled");
    setPhaseLabel("Cancelled");
    setResult(null);
    setError(null);
  }, []);

  const resetAnalysis = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    lastRecordsRef.current = [];
    setHasRecoverableRecords(false);
    setStatus("idle");
    setPhaseLabel("Idle");
    setProgress(INITIAL_PROGRESS);
    setResult(null);
    setError(null);
    setActiveHistoryId(null);
  }, []);

  const loadHistoryEntry = useCallback(
    (entry: AnalysisHistoryEntry) => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      lastRecordsRef.current = [];
      setHasRecoverableRecords(false);
      setResult(entry.analysis);
      setError(null);
      setActiveHistoryId(entry.id);
      setStatus(
        entry.analysis.isIncomplete ? "incomplete" : "completed"
      );
      setPhaseLabel("Loaded from local history");
    },
    []
  );

  const persistSnapshot = useCallback(
    (
      nextResult: AnalysisResult,
      isDemoData: boolean,
      datasetMeta?: DatasetMetadata | null
    ) => {
      const snapshotId = `run-${Date.now()}`;
      const historyEntry: AnalysisHistoryEntry = {
        id: snapshotId,
        createdAt: new Date().toISOString(),
        datasetName:
          datasetMeta?.fileName ?? "customer_journey_dataset.csv",
        datasetSource: datasetMeta?.source ?? "csv",
        isDemonstrationData: isDemoData,
        sessionCount: nextResult.totalCustomers,
        uniqueCustomers:
          nextResult.uniqueCustomers ?? nextResult.totalCustomers,
        averageRisk: nextResult.averageRisk,
        highRiskCustomers: nextResult.highRiskCustomers,
        mlModelVersion: nextResult.mlModelVersion ?? "rf-v1.0.0-onnx",
        mlStatus: nextResult.mlStatus ?? "completed",
        geminiStatus: nextResult.geminiStatus ?? "completed",
        analysis: nextResult,
      };

      void saveAnalysisSnapshot(historyEntry)
        .then(() => {
          setActiveHistoryId(snapshotId);
        })
        .catch(() => {
          // IndexedDB unavailable in private browsing or restricted contexts
        });

      return snapshotId;
    },
    []
  );

  const startAnalysis = useCallback(
    async (
      records: CustomerJourneyRecord[],
      isDemoData: boolean = false,
      datasetMeta?: DatasetMetadata | null,
      forceRerun: boolean = false
    ) => {
      if (!records.length) return;

      lastRecordsRef.current = records;
      lastMetaRef.current = { isDemoData, datasetMeta };
      setHasRecoverableRecords(true);

      const fingerprint = buildDatasetFingerprint(records, isDemoData);
      const cached = sessionCacheRef.current.get(fingerprint);
      if (
        !forceRerun &&
        cached &&
        cached.result.geminiStatus === "completed" &&
        !cached.result.isIncomplete
      ) {
        setResult(cached.result);
        setError(null);
        setActiveHistoryId(cached.historyId);
        setStatus("completed");
        setPhaseLabel("Restored from session cache");
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setResult(null);
      setError(null);
      setActiveHistoryId(null);
      setStatus("analyzing");
      setPhaseLabel("Running ONNX ML abandonment predictions...");

      const currentHealth = health ?? (await refreshHealth());
      const batchSize = currentHealth?.batchSize ?? 20;

      try {
        const nextResult = await analyzeDataset(records, {
          batchSize,
          isDemoData,
          signal: controller.signal,
          onProgress: (nextProgress) => {
            if (abortControllerRef.current === controller) {
              setProgress(nextProgress);
            }
          },
          onStatusChange: (phase) => {
            if (abortControllerRef.current !== controller) return;
            if (phase === "predicting") {
              setStatus("analyzing");
              setPhaseLabel(
                "Running ONNX ML abandonment predictions..."
              );
            } else if (phase === "analyzing") {
              setStatus("analyzing");
              setPhaseLabel(
                "Analyzing friction & recovery with Gemini AI..."
              );
            } else {
              setStatus("summarizing");
              setPhaseLabel("Generating Gemini executive summary...");
            }
          },
        });

        if (abortControllerRef.current !== controller) return;

        setResult(nextResult);
        setStatus(
          nextResult.isIncomplete ? "incomplete" : "completed"
        );
        setPhaseLabel(
          nextResult.isIncomplete ? "Completed (partial AI)" : "Completed"
        );

        const snapshotId = persistSnapshot(nextResult, isDemoData, datasetMeta);
        if (nextResult.geminiStatus === "completed" && !nextResult.isIncomplete) {
          sessionCacheRef.current.set(fingerprint, {
            result: nextResult,
            historyId: snapshotId,
          });
        }
      } catch (err) {
        if (abortControllerRef.current !== controller) return;

        if (
          err instanceof DOMException &&
          err.name === "AbortError"
        ) {
          setStatus("cancelled");
          setPhaseLabel("Cancelled");
          setResult(null);
          setError(null);
          return;
        }

        setResult(null);
        setStatus("error");
        setPhaseLabel("Failed");
        setError(
          err instanceof Error
            ? err.message
            : "Failed to run hybrid ML and Gemini AI analysis."
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    [health, persistSnapshot, refreshHealth]
  );

  const retryFailedBatches = useCallback(async () => {
    const existing = result;
    const records = lastRecordsRef.current;
    if (!existing || !records.length) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setError(null);
    setStatus("analyzing");
    setPhaseLabel("Retrying failed Gemini AI batches (preserving ML predictions)...");

    const currentHealth = health ?? (await refreshHealth());
    const batchSize = currentHealth?.batchSize ?? 20;
    const { isDemoData, datasetMeta } = lastMetaRef.current;

    try {
      const recoveredResult = await retryFailedGeminiBatches(
        records,
        existing,
        {
          batchSize,
          isDemoData,
          signal: controller.signal,
          onProgress: (nextProgress) => {
            if (abortControllerRef.current === controller) {
              setProgress(nextProgress);
            }
          },
          onStatusChange: (phase) => {
            if (abortControllerRef.current !== controller) return;
            if (phase === "summarizing") {
              setStatus("summarizing");
              setPhaseLabel("Regenerating Gemini executive summary...");
            }
          },
        }
      );

      if (abortControllerRef.current !== controller) return;

      setResult(recoveredResult);
      setStatus(
        recoveredResult.isIncomplete ? "incomplete" : "completed"
      );
      setPhaseLabel(
        recoveredResult.isIncomplete
          ? "Completed (partial AI)"
          : "Recovered & Completed"
      );

      const snapshotId = persistSnapshot(
        recoveredResult,
        isDemoData,
        datasetMeta
      );
      if (
        recoveredResult.geminiStatus === "completed" &&
        !recoveredResult.isIncomplete
      ) {
        const fingerprint = buildDatasetFingerprint(records, isDemoData);
        sessionCacheRef.current.set(fingerprint, {
          result: recoveredResult,
          historyId: snapshotId,
        });
      }
    } catch (err) {
      if (abortControllerRef.current !== controller) return;
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatus(existing.isIncomplete ? "incomplete" : "completed");
        setPhaseLabel("Retry cancelled");
        return;
      }
      setStatus(existing.isIncomplete ? "incomplete" : "completed");
      setError(
        err instanceof Error
          ? err.message
          : "Failed to retry incomplete Gemini batches."
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [health, persistSnapshot, refreshHealth, result]);

  const canRetryFailedBatches = Boolean(
    result &&
      (result.geminiStatus === "partial" ||
        result.geminiStatus === "unavailable") &&
      hasRecoverableRecords
  );

  const value = useMemo<AnalysisContextValue>(
    () => ({
      status,
      phaseLabel,
      progress,
      result,
      error,
      health,
      activeHistoryId,
      canRetryFailedBatches,
      startAnalysis,
      retryFailedBatches,
      cancelAnalysis,
      resetAnalysis,
      loadHistoryEntry,
      refreshHealth,
    }),
    [
      status,
      phaseLabel,
      progress,
      result,
      error,
      health,
      activeHistoryId,
      canRetryFailedBatches,
      startAnalysis,
      retryFailedBatches,
      cancelAnalysis,
      resetAnalysis,
      loadHistoryEntry,
      refreshHealth,
    ]
  );

  return (
    <AnalysisContext.Provider value={value}>
      {children}
    </AnalysisContext.Provider>
  );
}
