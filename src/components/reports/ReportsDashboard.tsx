"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useDataset } from "@/hooks/useDataset";
import { useReport } from "@/hooks/useReport";
import DatasetComparison from "@/components/reports/DatasetComparison";
import ReportCustomizer from "@/components/reports/ReportCustomizer";
import ReportExport from "@/components/reports/ReportExport";
import ReportPreview from "@/components/reports/ReportPreview";
import ReportSelector from "@/components/reports/ReportSelector";
import ReportSummary from "@/components/reports/ReportSummary";
import RevenueRisk from "@/components/reports/RevenueRisk";
import styles from "./ReportsDashboard.module.css";

export default function ReportsDashboard() {
  const { metadata: activeDatasetMeta } = useDataset();
  const {
    activeAnalysis,
    historyEntries,
    historyLoading,
    historyError,
    selectedSourceId,
    setSelectedSourceId,
    options,
    setReportType,
    updateOptions,
    report,
    showPreview,
    setShowPreview,
    isExportingPdf,
    statusMessage,
    errorMessage,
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
  } = useReport();

  if (!activeAnalysis && !historyLoading && historyEntries.length === 0) {
    return (
      <section className={`surface-card ${styles.emptyCard}`}>
        <h2 className={styles.title}>Reports &amp; Business Intelligence</h2>
        <p className={styles.subtitle}>
          No active or saved analysis snapshots found. Run a hybrid ML and
          Gemini analysis on Upload &amp; Analyze to generate executive,
          risk, friction, recovery, and ML evaluation reports.
        </p>
        <div className={styles.emptyActions}>
          <Link href="/upload" className="btn-primary">
            Go to Upload &amp; Analyze
          </Link>
          <Link href="/history" className="btn-secondary">
            View Analysis History
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className={styles.wrapper}>
      <header className={`${styles.pageHeader} no-print`}>
        <div>
          <h2 className={styles.title}>Reports &amp; Business Intelligence</h2>
          <p className={styles.subtitle}>
            Generate, customize, preview, compare, and export enterprise
            customer journey intelligence reports.
          </p>
        </div>
      </header>

      {errorMessage && (
        <div className={`${styles.alertError} no-print`} role="alert">
          <AlertCircle size={15} />
          <span>{errorMessage}</span>
        </div>
      )}

      {historyError && (
        <div className={`${styles.alertError} no-print`} role="alert">
          <AlertCircle size={15} />
          <span>{historyError}</span>
        </div>
      )}

      {statusMessage && (
        <div className={`${styles.alertSuccess} no-print`} role="status">
          <CheckCircle2 size={15} />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="no-print">
        <ReportSelector
          hasActiveAnalysis={Boolean(activeAnalysis)}
          activeDatasetName={
            activeDatasetMeta?.fileName ?? "Active session dataset"
          }
          historyEntries={historyEntries}
          selectedSourceId={selectedSourceId}
          onSelectSource={setSelectedSourceId}
          selectedReportType={options.reportType}
          onSelectReportType={setReportType}
        />
      </div>

      <div className="no-print">
        <ReportCustomizer options={options} onChange={updateOptions} />
      </div>

      <div className="no-print">
        <ReportExport
          disabled={!report}
          hasComparison={Boolean(comparisonResult)}
          isExportingPdf={isExportingPdf}
          showPreview={showPreview}
          onGenerate={handleGenerateReport}
          onTogglePreview={() => setShowPreview((prev) => !prev)}
          onDownloadPDF={handleDownloadPDF}
          onExportCSV={handleExportCSV}
          onExportJSON={handleExportJSON}
          onPrint={handlePrintReport}
        />
      </div>

      {report && (
        <>
          <div className="no-print">
            <ReportSummary report={report} />
          </div>

          <div className="no-print">
            <RevenueRisk financialRisk={report.financialRisk} />
          </div>
        </>
      )}

      <div className="no-print">
        <DatasetComparison
          historyEntries={historyEntries}
          previousId={previousComparisonId}
          currentId={currentComparisonId}
          onSelectPrevious={setPreviousComparisonId}
          onSelectCurrent={setCurrentComparisonId}
          comparison={comparisonResult}
        />
      </div>

      {report && showPreview && (
        <section className={styles.previewSection}>
          <div className={`${styles.previewBanner} no-print`}>
            <span>Document Preview (synchronized with PDF &amp; Print)</span>
          </div>
          <ReportPreview report={report} />
        </section>
      )}
    </div>
  );
}
