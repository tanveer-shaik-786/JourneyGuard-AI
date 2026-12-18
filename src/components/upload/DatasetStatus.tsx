"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  Download,
  RefreshCw,
  Trash2,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import { formatFileSize, formatNumber } from "@/lib/utils";

interface DatasetStatusProps {
  onAnalysisComplete?: () => void;
}

export default function DatasetStatus({
  onAnalysisComplete,
}: DatasetStatusProps) {
  const {
    records,
    metadata,
    validationErrors,
    uploadCSVFile,
    downloadActiveCSV,
    clearDataset,
  } = useDataset();

  const {
    status: analysisStatus,
    result: analysisResult,
    startAnalysis,
    resetAnalysis,
  } = useAnalysis();

  const isAnalyzing =
    analysisStatus === "analyzing" ||
    analysisStatus === "summarizing";

  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  if (!metadata) return null;

  async function handleReplaceSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    resetAnalysis();
    await uploadCSVFile(file);
  }

  async function handleAnalyzeClick() {
    if (!metadata) return;
    onAnalysisComplete?.();
    await startAnalysis(records, metadata.isDemonstrationData, metadata);
  }

  function handleRemoveDataset() {
    resetAnalysis();
    clearDataset();
  }

  const statusMeta =
    metadata.validationStatus === "valid"
      ? {
          label: "Validated",
          className:
            "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        }
      : metadata.validationStatus === "partial"
        ? {
            label: "Partial (rows skipped)",
            className:
              "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
          }
        : {
            label: "Invalid",
            className:
              "border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400",
          };

  return (
    <section className="surface-card p-5">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        aria-label="Replace CSV dataset"
        onChange={handleReplaceSelect}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">
              {metadata.fileName}
            </h3>

            <span
              className={`rounded-[6px] border px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>

            {metadata.isDemonstrationData && (
              <span className="surface-subtle text-muted px-2 py-0.5 text-[11px] font-medium">
                Demonstration data
              </span>
            )}
          </div>

          <p className="text-muted mt-1 text-xs">
            File size: {formatFileSize(metadata.fileSize)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={!records.length || isAnalyzing}
            onClick={() => void handleAnalyzeClick()}
          >
            {isAnalyzing && (
              <Loader2 size={14} className="animate-spin" />
            )}
            {isAnalyzing
              ? "Analyzing..."
              : analysisResult
                ? "Re-analyze data"
                : "Analyze data"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={!records.length}
            onClick={downloadActiveCSV}
          >
            <Download size={14} /> Export CSV
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={isAnalyzing}
            onClick={() => replaceInputRef.current?.click()}
          >
            <RefreshCw size={14} /> Replace dataset
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleRemoveDataset}
            aria-label="Remove dataset"
          >
            <Trash2 size={14} /> Remove dataset
          </button>
        </div>
      </div>

      {/* COMPACT METRIC STRIP */}
      <div className="border-divider mt-4 grid grid-cols-2 divide-y border-t pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="py-2 sm:py-0 sm:pr-4">
          <p className="text-muted text-xs">Total records</p>
          <p className="mt-1 text-lg font-semibold">
            {formatNumber(metadata.totalRows)}
          </p>
        </div>
        <div className="py-2 sm:px-4 sm:py-0">
          <p className="text-muted text-xs">Unique customers</p>
          <p className="mt-1 text-lg font-semibold">
            {formatNumber(metadata.uniqueCustomers)}
          </p>
        </div>
        <div className="py-2 sm:px-4 sm:py-0">
          <p className="text-muted text-xs">Valid records</p>
          <p className="mt-1 text-lg font-semibold">
            {formatNumber(metadata.validRecords)}
          </p>
        </div>
        <div className="py-2 sm:pl-4 sm:py-0">
          <p className="text-muted text-xs">Validation errors</p>
          <p
            className={`mt-1 text-lg font-semibold ${
              metadata.errorCount > 0
                ? "text-amber-600 dark:text-amber-400"
                : ""
            }`}
          >
            {formatNumber(metadata.errorCount)}
          </p>
        </div>
      </div>

      {metadata.missingOptionalColumns.length > 0 && (
        <p className="surface-subtle text-muted mt-4 px-3 py-2 text-xs">
          Missing optional columns:{" "}
          <span className="font-medium text-[var(--foreground)]">
            {metadata.missingOptionalColumns.join(", ")}
          </span>{" "}
          — omitted values are treated as Unknown.
        </p>
      )}

      {validationErrors.length > 0 && (
        <div className="mt-4 rounded-[6px] border border-amber-500/30 bg-amber-500/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              {validationErrors.length} row-level validation issue(s)
              detected
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline dark:text-amber-300"
              onClick={() => setShowErrors((prev) => !prev)}
            >
              {showErrors ? "Hide details" : "Inspect errors"}
              {showErrors ? (
                <ChevronUp size={14} />
              ) : (
                <ChevronDown size={14} />
              )}
            </button>
          </div>

          {showErrors && (
            <ul className="mt-2.5 max-h-40 space-y-1 overflow-y-auto text-xs text-amber-800 dark:text-amber-200">
              {validationErrors.slice(0, 50).map((error, index) => (
                <li
                  key={`${error.row}-${error.field ?? "row"}-${index}`}
                  className="border-divider border-t pt-1 first:border-t-0"
                >
                  {error.message}
                </li>
              ))}
              {validationErrors.length > 50 && (
                <li className="text-muted pt-1">
                  Showing first 50 of {validationErrors.length} errors.
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
