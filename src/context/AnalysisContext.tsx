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
import type { CustomerJourneyRecord } from "@/types/dataset";
import { analyzeDataset } from "@/services/analysis.service";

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
  progress: AnalysisProgressState;
  result: AnalysisResult | null;
  error: string | null;
  health: HealthStatus | null;
  startAnalysis: (
    records: CustomerJourneyRecord[],
    isDemoData?: boolean
  ) => Promise<void>;
  cancelAnalysis: () => void;
  resetAnalysis: () => void;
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
  const [progress, setProgress] =
    useState<AnalysisProgressState>(INITIAL_PROGRESS);
  const [result, setResult] = useState<AnalysisResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(
    null
  );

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
        // Ignore initial health check network failures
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
    setResult(null);
    setError(null);
  }, []);

  const resetAnalysis = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStatus("idle");
    setProgress(INITIAL_PROGRESS);
    setResult(null);
    setError(null);
  }, []);

  const startAnalysis = useCallback(
    async (
      records: CustomerJourneyRecord[],
      isDemoData: boolean = false
    ) => {
      if (!records.length) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setResult(null);
      setError(null);
      setStatus("analyzing");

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
            if (abortControllerRef.current === controller) {
              setStatus(phase);
            }
          },
        });

        if (abortControllerRef.current !== controller) return;

        setResult(nextResult);
        setStatus(
          nextResult.isIncomplete ? "incomplete" : "completed"
        );
      } catch (err) {
        if (abortControllerRef.current !== controller) return;

        if (
          err instanceof DOMException &&
          err.name === "AbortError"
        ) {
          setStatus("cancelled");
          setResult(null);
          setError(null);
          return;
        }

        setResult(null);
        setStatus("error");
        setError(
          err instanceof Error
            ? err.message
            : "Failed to analyze dataset with Gemini AI."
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
      progress,
      result,
      error,
      health,
      startAnalysis,
      cancelAnalysis,
      resetAnalysis,
      refreshHealth,
    }),
    [
      status,
      progress,
      result,
      error,
      health,
      startAnalysis,
      cancelAnalysis,
      resetAnalysis,
      refreshHealth,
    ]
  );

  return (
    <AnalysisContext.Provider value={value}>
      {children}
    </AnalysisContext.Provider>
  );
}
