"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { Upload, AlertCircle, Loader2 } from "lucide-react";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";

export default function CSVUploader() {
  const {
    status,
    errorMessage,
    uploadProgress,
    uploadCSVFile,
    loadSampleDataset,
  } = useDataset();
  const { resetAnalysis } = useAnalysis();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isLoading = status === "loading";

  async function handleFileSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    resetAnalysis();
    await uploadCSVFile(file);
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (isLoading) return;

    const file = event.dataTransfer.files?.[0];
    if (!file) return;

    resetAnalysis();
    await uploadCSVFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging && !isLoading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }

  function handleZoneKeyDown(
    event: KeyboardEvent<HTMLDivElement>
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  }

  return (
    <section className="surface-card p-5">
      <div>
        <h2 className="text-sm font-semibold">
          Upload CSV dataset
        </h2>
        <p className="text-muted mt-0.5 text-xs">
          CSV format · Maximum 5 MB · Up to 1,250 session records
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        aria-label="Select customer journey CSV file"
        onChange={handleFileSelect}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Drag and drop your CSV file here or press Enter to browse"
        onClick={() => {
          if (!isLoading) fileInputRef.current?.click();
        }}
        onKeyDown={handleZoneKeyDown}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-[6px] border border-dashed px-4 py-6 text-center transition-colors ${
          isDragging
            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
            : "border-divider bg-[var(--surface-subtle)] hover:border-[var(--accent)]"
        }`}
      >
        <div className="text-muted mb-2">
          {isLoading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Upload size={20} />
          )}
        </div>

        <p className="text-xs font-medium">
          {isLoading
            ? "Validating CSV dataset..."
            : isDragging
              ? "Drop CSV file to upload"
              : "Drag and drop a CSV file here, or click to browse"}
        </p>

        {isLoading && (
          <div className="mt-3 w-full max-w-xs">
            <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-[var(--track)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {status === "error" && errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-[6px] border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={isLoading}
          onClick={() => fileInputRef.current?.click()}
        >
          Browse file
        </button>

        <button
          type="button"
          className="btn-secondary"
          disabled={isLoading}
          onClick={() => {
            resetAnalysis();
            void loadSampleDataset();
          }}
        >
          Load sample dataset
        </button>
      </div>
    </section>
  );
}
