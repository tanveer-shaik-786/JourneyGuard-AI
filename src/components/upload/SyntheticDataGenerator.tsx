"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import { exportCSV } from "@/services/csv.service";
import { generateSyntheticData } from "@/services/synthetic.service";
import type { SyntheticDatasetSize } from "@/types/dataset";

const DATASET_SIZES: SyntheticDatasetSize[] = [
  100,
  500,
  1000,
  1250,
];

export default function SyntheticDataGenerator() {
  const {
    records,
    metadata,
    status,
    generateSyntheticDataset,
    downloadActiveCSV,
  } = useDataset();
  const { resetAnalysis } = useAnalysis();

  const [selectedSize, setSelectedSize] =
    useState<SyntheticDatasetSize>(1250);

  const isLoading = status === "loading";
  const hasSyntheticActive =
    metadata?.source === "synthetic" && records.length > 0;

  function handleGenerate() {
    resetAnalysis();
    generateSyntheticDataset(selectedSize);
  }

  function handleDownload() {
    if (hasSyntheticActive) {
      downloadActiveCSV();
      return;
    }

    const generated = generateSyntheticData(selectedSize, 42);
    const csvContent = exportCSV(generated.records);
    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = generated.metadata.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="surface-card flex flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            Synthetic data generator
          </h2>
          <span className="surface-subtle text-muted px-2 py-0.5 text-[11px] font-medium">
            Demonstration data
          </span>
        </div>

        <p className="text-muted mt-1 text-xs leading-5">
          Generates raw behavioral session records across payment,
          delivery, product comparison, and checkout scenarios without
          predetermined AI risk scores.
        </p>

        <div className="mt-4">
          <label
            htmlFor="synthetic-record-count"
            className="text-muted mb-1.5 block text-xs font-medium"
          >
            Record count
          </label>
          <select
            id="synthetic-record-count"
            className="enterprise-input text-xs"
            aria-label="Synthetic dataset record count"
            value={selectedSize}
            disabled={isLoading}
            onChange={(event) =>
              setSelectedSize(
                Number(event.target.value) as SyntheticDatasetSize
              )
            }
          >
            {DATASET_SIZES.map((size) => (
              <option key={size} value={size}>
                {size.toLocaleString()} customer records
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={isLoading}
          onClick={handleGenerate}
        >
          {hasSyntheticActive
            ? "Regenerate dataset"
            : "Generate dataset"}
        </button>

        <button
          type="button"
          className="btn-secondary"
          disabled={isLoading}
          onClick={handleDownload}
        >
          <Download size={14} /> Download CSV
        </button>
      </div>
    </section>
  );
}
