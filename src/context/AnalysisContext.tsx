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
import { analyzeDataset } from "@/services/analysis.service";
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

export interface AnalysisContextValue {
  status: AnalysisStatus;
  phaseLabel: string;
  progress: AnalysisProgressState;
  result: AnalysisResult | null;
  error: string | null;
  health: HealthStatus | null;
  activeHistoryId: string | null;
  startAnalysis: (
    records: CustomerJourneyRecord[],
    isDemoData?: boolean,
    datasetMeta?: DatasetMetadata | null
  ) => Promise<void>;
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

  const abortControllerRef = useRef<AbortController | null>(
    null
  );

  const refreshHealth =
    useCallback(async (): Promise<HealthStatus | null> => {
      try {
        const response = await fetch("/api/health");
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

    fetch("/api/health")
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

  const startAnalysis = useCallback(
    async (
      records: CustomerJourneyRecord[],
      isDemoData: boolean = false,
      datasetMeta?: DatasetMetadata | null
    ) => {
      if (!records.length) return;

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
        setPhaseLabel("Completed");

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
          mlModelVersion:
            nextResult.mlModelVersion ?? "rf-v1.0.0-onnx",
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
    [health, refreshHealth]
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
      startAnalysis,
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
      startAnalysis,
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
