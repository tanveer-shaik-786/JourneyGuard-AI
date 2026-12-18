"use client";

import { useState } from "react";
import {
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Printer,
} from "lucide-react";
import type { CsvExportKind } from "@/hooks/useReport";
import styles from "./ReportExport.module.css";

interface ReportExportProps {
  disabled: boolean;
  hasComparison: boolean;
  isExportingPdf: boolean;
  showPreview: boolean;
  onGenerate: () => void;
  onTogglePreview: () => void;
  onDownloadPDF: () => void;
  onExportCSV: (kind: CsvExportKind) => void;
  onExportJSON: () => void;
  onPrint: () => void;
}

export default function ReportExport({
  disabled,
  hasComparison,
  isExportingPdf,
  showPreview,
  onGenerate,
  onTogglePreview,
  onDownloadPDF,
  onExportCSV,
  onExportJSON,
  onPrint,
}: ReportExportProps) {
  const [csvKind, setCsvKind] = useState<CsvExportKind>("sessions");

  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.row}>
        <div>
          <h3 className={styles.title}>3. Generate, Preview &amp; Export</h3>
          <p className={styles.subtitle}>
            Export synchronized PDF, formula-safe CSV, structured JSON, or
            print-ready document views.
          </p>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className="btn-primary"
            disabled={disabled}
            onClick={onGenerate}
          >
            <FileText size={14} /> Generate report
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={disabled}
            onClick={onTogglePreview}
          >
            <Eye size={14} /> {showPreview ? "Hide preview" : "Preview report"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={disabled || isExportingPdf}
            onClick={onDownloadPDF}
          >
            <Download size={14} />{" "}
            {isExportingPdf ? "Generating PDF..." : "Download PDF"}
          </button>

          <div className={styles.csvGroup}>
            <select
              aria-label="CSV export dataset"
              className={`enterprise-select ${styles.csvSelect}`}
              value={csvKind}
              onChange={(e) => setCsvKind(e.target.value as CsvExportKind)}
              disabled={disabled}
            >
              <option value="sessions">Complete sessions CSV</option>
              <option value="high_risk">High &amp; critical risk CSV</option>
              <option value="friction">Friction analysis CSV</option>
              <option value="recovery">Recovery recommendations CSV</option>
              {hasComparison && (
                <option value="comparison">Dataset comparison CSV</option>
              )}
            </select>
            <button
              type="button"
              className="btn-secondary"
              disabled={disabled && csvKind !== "comparison"}
              onClick={() => onExportCSV(csvKind)}
            >
              <FileSpreadsheet size={14} /> Export CSV
            </button>
          </div>

          <button
            type="button"
            className="btn-secondary"
            disabled={disabled}
            onClick={onExportJSON}
          >
            <FileCode2 size={14} /> Export JSON
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={disabled}
            onClick={onPrint}
          >
            <Printer size={14} /> Print report
          </button>
        </div>
      </div>
    </section>
  );
}
