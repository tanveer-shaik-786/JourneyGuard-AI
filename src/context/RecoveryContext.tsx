"use client";

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { calculateRecoveryStatistics } from "@/lib/recovery-statistics";
import { buildRecoveryCandidates } from "@/services/recovery.service";
import {
  exportRecoveryCSV,
  exportRecoveryJSON,
  triggerFileDownload,
} from "@/services/export.service";
import type {
  RecoveryActionStatusType,
  RecoveryCandidate,
  RecoveryStatistics,
} from "@/types/recovery";

export interface RecoveryContextValue {
  candidates: RecoveryCandidate[];
  excludedCount: number;
  statistics: RecoveryStatistics;
  updateActionStatus: (
    sessionId: string,
    status: RecoveryActionStatusType
  ) => void;
  resetStatuses: () => void;
  exportCSV: () => void;
  exportJSON: () => void;
}

export const RecoveryContext =
  createContext<RecoveryContextValue | null>(null);

export function RecoveryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { result: analysis } = useAnalysis();
  const [statusMapByAnalysis, setStatusMapByAnalysis] = useState<{
    analysisRef: typeof analysis;
    statuses: Record<string, RecoveryActionStatusType>;
  }>({
    analysisRef: null,
    statuses: {},
  });

  // Automatically discard stale local statuses whenever analysis results change or reset
  const activeStatusMap = useMemo(() => {
    if (!analysis || statusMapByAnalysis.analysisRef !== analysis) {
      return {};
    }
    return statusMapByAnalysis.statuses;
  }, [analysis, statusMapByAnalysis]);

  const { eligibleCandidates, excludedCount, cartBenchmark } =
    useMemo(() => {
      if (!analysis?.customers.length) {
        return {
          eligibleCandidates: [],
          excludedCount: 0,
          cartBenchmark: 5000,
        };
      }

      return buildRecoveryCandidates(
        analysis.customers,
        activeStatusMap
      );
    }, [analysis, activeStatusMap]);

  const statistics = useMemo(
    () =>
      calculateRecoveryStatistics(eligibleCandidates, cartBenchmark),
    [eligibleCandidates, cartBenchmark]
  );

  const updateActionStatus = useCallback(
    (sessionId: string, status: RecoveryActionStatusType) => {
      setStatusMapByAnalysis((prev) => {
        const baseStatuses =
          prev.analysisRef === analysis ? prev.statuses : {};
        return {
          analysisRef: analysis,
          statuses: {
            ...baseStatuses,
            [sessionId]: status,
          },
        };
      });
    },
    [analysis]
  );

  const resetStatuses = useCallback(() => {
    setStatusMapByAnalysis({
      analysisRef: analysis,
      statuses: {},
    });
  }, [analysis]);

  const exportCSV = useCallback(() => {
    if (!eligibleCandidates.length) return;
    const csv = exportRecoveryCSV(eligibleCandidates);
    triggerFileDownload(
      csv,
      "journeyguard-recovery-actions.csv",
      "text/csv;charset=utf-8;"
    );
  }, [eligibleCandidates]);

  const exportJSON = useCallback(() => {
    if (!eligibleCandidates.length) return;
    const json = exportRecoveryJSON(eligibleCandidates, statistics);
    triggerFileDownload(
      json,
      "journeyguard-recovery-actions.json",
      "application/json"
    );
  }, [eligibleCandidates, statistics]);

  const value = useMemo<RecoveryContextValue>(
    () => ({
      candidates: eligibleCandidates,
      excludedCount,
      statistics,
      updateActionStatus,
      resetStatuses,
      exportCSV,
      exportJSON,
    }),
    [
      eligibleCandidates,
      excludedCount,
      statistics,
      updateActionStatus,
      resetStatuses,
      exportCSV,
      exportJSON,
    ]
  );

  return (
    <RecoveryContext.Provider value={value}>
      {children}
    </RecoveryContext.Provider>
  );
}
