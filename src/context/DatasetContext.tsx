"use client";

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AnalysisResult } from "@/types/analysis";
import type {
  CustomerJourneyRecord,
  DatasetLoadStatus,
  DatasetMetadata,
  RowValidationError,
  SyntheticDatasetSize,
} from "@/types/dataset";
import { exportCSV, parseCSV, validateCSV } from "@/services/csv.service";
import { generateSyntheticData } from "@/services/synthetic.service";
import { evaluateBehavioralRecords } from "@/lib/demo-data";

export interface DatasetContextValue {
  records: CustomerJourneyRecord[];
  metadata: DatasetMetadata | null;
  validationErrors: RowValidationError[];
  status: DatasetLoadStatus;
  errorMessage: string | null;
  uploadProgress: number;
  analysis: AnalysisResult | null;
  isAnalyzing: boolean;
  uploadCSVFile: (file: File) => Promise<void>;
  loadSampleDataset: () => Promise<void>;
  generateSyntheticDataset: (size: SyntheticDatasetSize) => void;
  downloadActiveCSV: () => void;
  clearDataset: () => void;
  analyzeWithAI: () => Promise<void>;
}

export const DatasetContext =
  createContext<DatasetContextValue | null>(null);

export function DatasetProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [records, setRecords] = useState<CustomerJourneyRecord[]>(
    []
  );
  const [metadata, setMetadata] =
    useState<DatasetMetadata | null>(null);
  const [validationErrors, setValidationErrors] = useState<
    RowValidationError[]
  >([]);
  const [status, setStatus] =
    useState<DatasetLoadStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    null
  );
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analysis, setAnalysis] =
    useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [syntheticSeed, setSyntheticSeed] = useState(42);

  const uploadCSVFile = useCallback(async (file: File) => {
    setStatus("loading");
    setErrorMessage(null);
    setValidationErrors([]);
    setAnalysis(null);
    setUploadProgress(25);

    try {
      setUploadProgress(60);
      const result = await parseCSV(file);
      setUploadProgress(100);

      setMetadata(result.metadata);
      setValidationErrors(result.errors);

      if (!result.isValid) {
        setRecords([]);
        setStatus("error");
        setErrorMessage(
          result.fatalError || "Unable to validate CSV dataset."
        );
        return;
      }

      setRecords(result.records);
      setStatus("ready");
    } catch (error) {
      setRecords([]);
      setMetadata(null);
      setValidationErrors([]);
      setUploadProgress(0);
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unexpected error while reading CSV file."
      );
    }
  }, []);

  const loadSampleDataset = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(null);
    setValidationErrors([]);
    setAnalysis(null);
    setUploadProgress(30);

    try {
      const response = await fetch(
        "/datasets/sample_customer_data.csv"
      );

      if (!response.ok) {
        throw new Error(
          `Failed to load sample dataset (HTTP ${response.status}).`
        );
      }

      setUploadProgress(70);
      const csvText = await response.text();
      const byteSize = new Blob([csvText]).size;

      const result = validateCSV(csvText, {
        fileName: "sample_customer_data.csv",
        fileSize: byteSize,
        source: "sample",
      });

      setUploadProgress(100);
      setMetadata(result.metadata);
      setValidationErrors(result.errors);

      if (!result.isValid) {
        setRecords([]);
        setStatus("error");
        setErrorMessage(
          result.fatalError || "Sample CSV failed validation."
        );
        return;
      }

      setRecords(result.records);
      setStatus("ready");
    } catch (error) {
      setRecords([]);
      setMetadata(null);
      setValidationErrors([]);
      setUploadProgress(0);
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load sample CSV dataset."
      );
    }
  }, []);

  const generateSyntheticDataset = useCallback(
    (size: SyntheticDatasetSize) => {
      setStatus("loading");
      setErrorMessage(null);
      setValidationErrors([]);
      setAnalysis(null);
      setUploadProgress(50);

      const nextSeed = syntheticSeed + 1;
      setSyntheticSeed(nextSeed);

      const generated = generateSyntheticData(size, nextSeed);

      setRecords(generated.records);
      setMetadata(generated.metadata);
      setUploadProgress(100);
      setStatus("ready");
    },
    [syntheticSeed]
  );

  const downloadActiveCSV = useCallback(() => {
    if (!records.length) return;

    const csvString = exportCSV(records);
    const blob = new Blob([csvString], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
      metadata?.fileName || "journeyguard-dataset.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [records, metadata]);

  const clearDataset = useCallback(() => {
    setRecords([]);
    setMetadata(null);
    setValidationErrors([]);
    setErrorMessage(null);
    setUploadProgress(0);
    setAnalysis(null);
    setIsAnalyzing(false);
    setStatus("idle");
  }, []);

  const analyzeWithAI = useCallback(async () => {
    if (!records.length) return;

    setIsAnalyzing(true);
    try {
      // Short micro-yield keeps loading UI responsive before Phase 4 API integration
      await new Promise((resolve) => setTimeout(resolve, 250));
      const nextAnalysis = evaluateBehavioralRecords(
        records,
        metadata?.isDemonstrationData ?? false
      );
      setAnalysis(nextAnalysis);
    } finally {
      setIsAnalyzing(false);
    }
  }, [records, metadata]);

  const value = useMemo<DatasetContextValue>(
    () => ({
      records,
      metadata,
      validationErrors,
      status,
      errorMessage,
      uploadProgress,
      analysis,
      isAnalyzing,
      uploadCSVFile,
      loadSampleDataset,
      generateSyntheticDataset,
      downloadActiveCSV,
      clearDataset,
      analyzeWithAI,
    }),
    [
      records,
      metadata,
      validationErrors,
      status,
      errorMessage,
      uploadProgress,
      analysis,
      isAnalyzing,
      uploadCSVFile,
      loadSampleDataset,
      generateSyntheticDataset,
      downloadActiveCSV,
      clearDataset,
      analyzeWithAI,
    ]
  );

  return (
    <DatasetContext.Provider value={value}>
      {children}
    </DatasetContext.Provider>
  );
}
