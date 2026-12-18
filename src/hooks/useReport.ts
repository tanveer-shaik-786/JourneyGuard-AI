"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useDataset } from "@/hooks/useDataset";
import { useRecovery } from "@/hooks/useRecovery";
import {
  createDefaultReportOptions,
  REPORT_TEMPLATES,
} from "@/lib/report-templates";
import { buildReportFilename } from "@/lib/report-utils";
import { compareAnalysisSnapshots } from "@/services/comparison.service";
import {
  exportComparisonCSV,
  exportFrictionAnalysisCSV,
  exportHighRiskSessionsCSV,
  exportReportJSON,
  exportReportRecoveryCSV,
  exportSessionsCSV,
  triggerFileDownload,
} from "@/services/export.service";
import {
  listAnalysisHistory,
  type AnalysisHistoryEntry,
} from "@/services/history.service";
import { generateReportPDF } from "@/services/pdf.service";
import {
  buildReportData,
  fetchModelEvaluationBundle,
  type ModelEvaluationBundle,
  type ReportSourceSnapshot,
} from "@/services/report.service";
import type {
  ReportComparison,
  ReportData,
  ReportOptions,
  ReportType,
} from "@/types/report";

export type CsvExportKind =
  | "sessions"
  | "high_risk"
  | "friction"
  | "recovery"
  | "comparison";

export function useReport() {
  const { result: activeAnalysis, activeHistoryId } = useAnalysis();
  const { metadata: activeDatasetMeta } = useDataset();
  const { candidates: activeRecoveryCandidates } = useRecovery();

  const [historyEntries, setHistoryEntries] = useState<
    AnalysisHistoryEntry[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [selectedSourceId, setSelectedSourceId] =
    useState<string>("active");
  const [options, setOptions] = useState<ReportOptions>(() =>
    createDefaultReportOptions("executive_summary")
  );

  const [mlBundle, setMlBundle] = useState<ModelEvaluationBundle>({
    available: false,
    evaluation: null,
    featureImportance: [],
    schema: null,
  });
  const [mlLoading, setMlLoading] = useState(true);

  const [generatedReport, setGeneratedReport] =
    useState<ReportData | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [previousComparisonId, setPreviousComparisonId] =
    useState<string>("");
  const [currentComparisonId, setCurrentComparisonId] =
    useState<string>("");

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const entries = await listAnalysisHistory();
      setHistoryEntries(entries);

      if (entries.length >= 2) {
        setCurrentComparisonId((prev) => prev || entries[0].id);
        setPreviousComparisonId((prev) => prev || entries[1].id);
      } else if (entries.length === 1) {
        setCurrentComparisonId((prev) => prev || entries[0].id);
        setPreviousComparisonId((prev) => prev || entries[0].id);
      }
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "Unable to load IndexedDB analysis history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    listAnalysisHistory()
      .then((entries) => {
        if (!active) return;
        setHistoryEntries(entries);
        setHistoryError(null);

        if (entries.length >= 2) {
          setCurrentComparisonId((prev) => prev || entries[0].id);
          setPreviousComparisonId((prev) => prev || entries[1].id);
        } else if (entries.length === 1) {
          setCurrentComparisonId((prev) => prev || entries[0].id);
          setPreviousComparisonId((prev) => prev || entries[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setHistoryError(
          err instanceof Error
            ? err.message
            : "Unable to load IndexedDB analysis history."
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeAnalysis]);

  useEffect(() => {
    let active = true;
    fetchModelEvaluationBundle()
      .then((bundle) => {
        if (active) setMlBundle(bundle);
      })
      .finally(() => {
        if (active) setMlLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Fall back to first history entry if no active analysis exists
  const effectiveSourceId = useMemo(() => {
    if (selectedSourceId === "active" && activeAnalysis) {
      return "active";
    }
    if (
      selectedSourceId !== "active" &&
      historyEntries.some((entry) => entry.id === selectedSourceId)
    ) {
      return selectedSourceId;
    }
    if (activeAnalysis) return "active";
    if (historyEntries.length > 0) return historyEntries[0].id;
    return "none";
  }, [selectedSourceId, activeAnalysis, historyEntries]);

  const activeSourceSnapshot =
    useMemo<ReportSourceSnapshot | null>(() => {
      if (effectiveSourceId === "active" && activeAnalysis) {
        return {
          analysisId: activeHistoryId,
          datasetName:
            activeDatasetMeta?.fileName ?? "Active session dataset",
          datasetSource: activeDatasetMeta?.isDemonstrationData
            ? "Synthetic demonstration dataset"
            : "Uploaded CSV dataset",
          isDemonstrationData: Boolean(
            activeDatasetMeta?.isDemonstrationData
          ),
          analysisTimestamp: new Date().toISOString(),
          analysis: activeAnalysis,
          recoveryCandidates: activeRecoveryCandidates,
        };
      }

      const historyEntry = historyEntries.find(
        (entry) => entry.id === effectiveSourceId
      );
      if (!historyEntry) return null;

      return {
        analysisId: historyEntry.id,
        datasetName: historyEntry.datasetName,
        datasetSource: historyEntry.isDemonstrationData
          ? "Synthetic demonstration dataset"
          : "Uploaded CSV dataset",
        isDemonstrationData: historyEntry.isDemonstrationData,
        analysisTimestamp: historyEntry.createdAt,
        analysis: historyEntry.analysis,
      };
    }, [
      effectiveSourceId,
      activeAnalysis,
      activeHistoryId,
      activeDatasetMeta,
      activeRecoveryCandidates,
      historyEntries,
    ]);

  // Keep live report synchronized with current snapshot, options, and ML metrics
  const currentReport = useMemo<ReportData | null>(() => {
    if (!activeSourceSnapshot) return null;
    return buildReportData(activeSourceSnapshot, options, mlBundle);
  }, [activeSourceSnapshot, options, mlBundle]);

  const reportToDisplay = generatedReport ?? currentReport;

  const setReportType = useCallback((type: ReportType) => {
    const defaults = createDefaultReportOptions(type);
    setOptions((prev) => ({
      ...defaults,
      riskFilters: prev.riskFilters,
      customTitle: REPORT_TEMPLATES[type].defaultTitle,
    }));
    setGeneratedReport(null);
  }, []);

  const updateOptions = useCallback(
    (updater: (prev: ReportOptions) => ReportOptions) => {
      setOptions((prev) => updater(prev));
      setGeneratedReport(null);
    },
    []
  );

  const handleGenerateReport = useCallback(() => {
    setErrorMessage(null);
    if (!activeSourceSnapshot) {
      setErrorMessage(
        "No valid analysis snapshot is selected. Run an analysis or select a saved snapshot."
      );
      return null;
    }
    const built = buildReportData(
      activeSourceSnapshot,
      options,
      mlBundle
    );
    setGeneratedReport(built);
    setShowPreview(true);
    setStatusMessage(
      `Generated "${built.metadata.title}" (${built.kpis.totalSessions} sessions).`
    );
    return built;
  }, [activeSourceSnapshot, options, mlBundle]);

  const comparisonResult = useMemo<ReportComparison | null>(() => {
    const prev = historyEntries.find((e) => e.id === previousComparisonId);
    const curr = historyEntries.find((e) => e.id === currentComparisonId);
    if (!prev || !curr) return null;
    return compareAnalysisSnapshots(prev, curr);
  }, [historyEntries, previousComparisonId, currentComparisonId]);

  const handleDownloadPDF = useCallback(async () => {
    const target = reportToDisplay;
    if (!target) {
      setErrorMessage("Generate or select a valid analysis before exporting PDF.");
      return;
    }

    setErrorMessage(null);
    setIsExportingPdf(true);
    try {
      const { blob, fileName } = await generateReportPDF(target);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatusMessage(`Downloaded PDF: ${fileName}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `PDF generation failed: ${err.message}`
          : "PDF generation failed."
      );
    } finally {
      setIsExportingPdf(false);
    }
  }, [reportToDisplay]);

  const handleExportCSV = useCallback(
    (kind: CsvExportKind) => {
      setErrorMessage(null);
      if (kind === "comparison") {
        if (!comparisonResult) {
          setErrorMessage("Select two historical snapshots to export comparison CSV.");
          return;
        }
        const csv = exportComparisonCSV(comparisonResult);
        const fileName = buildReportFilename(
          options.reportType,
          "csv",
          "comparison"
        );
        triggerFileDownload(csv, fileName, "text/csv;charset=utf-8;");
        setStatusMessage(`Exported comparison CSV: ${fileName}`);
        return;
      }

      if (!reportToDisplay) {
        setErrorMessage("No valid report data available to export CSV.");
        return;
      }

      let csv = "";
      let suffix = "sessions";
      if (kind === "sessions") {
        csv = exportSessionsCSV(reportToDisplay);
        suffix = "sessions";
      } else if (kind === "high_risk") {
        csv = exportHighRiskSessionsCSV(reportToDisplay);
        suffix = "high_risk_sessions";
      } else if (kind === "friction") {
        csv = exportFrictionAnalysisCSV(reportToDisplay);
        suffix = "friction_analysis";
      } else if (kind === "recovery") {
        csv = exportReportRecoveryCSV(reportToDisplay);
        suffix = "recovery_strategy";
      }

      const fileName = buildReportFilename(
        reportToDisplay.metadata.reportType,
        "csv",
        suffix,
        new Date(reportToDisplay.metadata.generatedAt)
      );
      triggerFileDownload(csv, fileName, "text/csv;charset=utf-8;");
      setStatusMessage(`Exported CSV: ${fileName}`);
    },
    [comparisonResult, options.reportType, reportToDisplay]
  );

  const handleExportJSON = useCallback(() => {
    setErrorMessage(null);
    if (!reportToDisplay) {
      setErrorMessage("No valid report data available to export JSON.");
      return;
    }
    const json = exportReportJSON(reportToDisplay);
    const fileName = buildReportFilename(
      reportToDisplay.metadata.reportType,
      "json",
      undefined,
      new Date(reportToDisplay.metadata.generatedAt)
    );
    triggerFileDownload(json, fileName, "application/json;charset=utf-8;");
    setStatusMessage(`Exported JSON: ${fileName}`);
  }, [reportToDisplay]);

  const handlePrintReport = useCallback(() => {
    if (!reportToDisplay) {
      setErrorMessage("No valid report available to print.");
      return;
    }
    setShowPreview(true);
    setTimeout(() => {
      window.print();
    }, 100);
  }, [reportToDisplay]);

  return {
    activeAnalysis,
    historyEntries,
    historyLoading,
    historyError,
    refreshHistory,
    selectedSourceId: effectiveSourceId,
    setSelectedSourceId,
    options,
    setReportType,
    updateOptions,
    mlLoading,
    mlBundle,
    report: reportToDisplay,
    showPreview,
    setShowPreview,
    isExportingPdf,
    statusMessage,
    errorMessage,
    setErrorMessage,
    handleGenerateReport,
    handleDownloadPDF,
    handleExportCSV,
    handleExportJSON,
    handlePrintReport,
    previousComparisonId,
    setPreviousComparisonId,
    currentComparisonId,
    setCurrentComparisonId,
    comparisonResult,
  };
}
