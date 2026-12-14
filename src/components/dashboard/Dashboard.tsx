"use client";

import { useState } from "react";
import { Download, AlertTriangle } from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import StatCard from "./StatCard";
import RiskDistribution from "./RiskDistribution";
import FrictionChart from "./FrictionChart";
import CustomerTable from "./CustomerTable";
import CustomerDetails from "./CustomerDetails";
import FrictionBreakdown from "./FrictionBreakdown";
import RiskSegmentation from "./RiskSegmentation";
import AIInsights from "@/components/ai/AIInsights";
import AnalysisProgress from "@/components/ai/AnalysisProgress";
import AnalysisError from "@/components/ai/AnalysisError";
import RecoveryDashboard from "@/components/recovery/RecoveryDashboard";
import CSVUploader from "@/components/upload/CSVUploader";
import SyntheticDataGenerator from "@/components/upload/SyntheticDataGenerator";
import DatasetStatus from "@/components/upload/DatasetStatus";
import DatasetPreview from "@/components/upload/DatasetPreview";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import { formatNumber } from "@/lib/utils";
import type {
  Customer,
  NavigationTab,
  Theme,
} from "@/types/analysis";

const PAGE_TITLES: Record<NavigationTab, string> = {
  Overview: "Customer journey analysis",
  "Risk Analysis": "Customer risk assessment",
  Recovery: "Recovery action center",
  Reports: "Analysis reports",
};

export default function Dashboard() {
  const { records, metadata } = useDataset();
  const {
    status: analysisStatus,
    progress,
    result: analysis,
    error: analysisError,
    health,
    startAnalysis,
    cancelAnalysis,
    resetAnalysis,
  } = useAnalysis();

  const [activeTab, setActiveTab] =
    useState<NavigationTab>("Overview");
  const [theme, setTheme] = useState<Theme>("light");
  const [selectedSessionKey, setSelectedSessionKey] = useState("");
  const [showDataSources, setShowDataSources] = useState(false);

  const customers = analysis?.customers ?? [];
  const selectedCustomer =
    customers.find(
      (customer) =>
        (customer.sessionId ?? customer.id) === selectedSessionKey
    ) || customers[0];

  const isRunning =
    analysisStatus === "analyzing" ||
    analysisStatus === "summarizing";

  function handleCustomerSelect(customer: Customer) {
    setSelectedSessionKey(customer.sessionId ?? customer.id);
    setActiveTab("Risk Analysis");
  }

  function handleThemeChange() {
    setTheme((previous) =>
      previous === "dark" ? "light" : "dark"
    );
  }

  function handleStartAI() {
    if (!records.length) return;
    setShowDataSources(false);
    void startAnalysis(
      records,
      metadata?.isDemonstrationData ?? false
    );
  }

  function handleDownload() {
    if (!analysis) return;

    const report = {
      project: "JourneyGuard AI",
      source: metadata?.isDemonstrationData
        ? "Synthetic / demonstration dataset"
        : "Uploaded CSV dataset",
      fileName: metadata?.fileName ?? "dataset.csv",
      model: health?.model ?? "gemini",
      analysisMode: analysis.analysisMode ?? "ai",
      generatedAt: new Date().toISOString(),
      ...analysis,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "journeyguard-report.json";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="main-content">
        <Header
          theme={theme}
          activeTab={activeTab}
          pageTitle={PAGE_TITLES[activeTab]}
          datasetCount={records.length}
          datasetName={metadata?.fileName}
          canExport={Boolean(analysis)}
          onThemeChange={handleThemeChange}
          onExportReport={handleDownload}
        />

        <main className="page-container space-y-6">
          {/* DATASET WORKSPACE */}
          {(activeTab === "Overview" || !records.length) && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">
                    Dataset workspace
                  </h2>
                  <p className="text-muted text-xs">
                    Upload a customer journey CSV or generate synthetic
                    behavioral records
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {health && (
                    <span
                      className={`rounded-[6px] border px-2.5 py-1 text-[11px] font-medium ${
                        health.geminiConfigured
                          ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {health.geminiConfigured
                        ? `AI Ready · ${health.model} (batch ${health.batchSize})`
                        : "GEMINI_API_KEY not configured"}
                    </span>
                  )}

                  {records.length > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={isRunning}
                      onClick={() =>
                        setShowDataSources((previous) => !previous)
                      }
                    >
                      {showDataSources
                        ? "Hide data sources"
                        : "Switch / Generate data"}
                    </button>
                  )}
                </div>
              </div>

              {(!records.length || showDataSources) && (
                <div className="dashboard-grid">
                  <CSVUploader />
                  <SyntheticDataGenerator />
                </div>
              )}

              {records.length > 0 && (
                <>
                  <DatasetStatus
                    onAnalysisComplete={() =>
                      setShowDataSources(false)
                    }
                  />
                  <DatasetPreview />
                </>
              )}
            </div>
          )}

          {/* EMPTY, LOADING, ERROR, CANCELLED, OR PRE-ANALYSIS STATES */}
          {!records.length ? (
            <section className="surface-card flex min-h-[200px] flex-col items-center justify-center p-8 text-center">
              <h2 className="text-sm font-semibold">
                No active dataset
              </h2>
              <p className="text-muted mt-1 max-w-md text-xs leading-5">
                Upload a customer journey CSV file, load the sample
                dataset, or generate synthetic behavioral records above
                to begin analysis.
              </p>
            </section>
          ) : isRunning ? (
            <AnalysisProgress
              status={analysisStatus}
              progress={progress}
              onCancel={cancelAnalysis}
            />
          ) : analysisStatus === "error" && analysisError ? (
            <AnalysisError
              message={analysisError}
              onRetry={handleStartAI}
              onReset={resetAnalysis}
            />
          ) : !analysis ? (
            <section className="surface-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold">
                  {analysisStatus === "cancelled"
                    ? "Analysis cancelled"
                    : "Dataset ready for analysis"}
                </h2>
                <p className="text-muted mt-1 text-xs leading-5">
                  {formatNumber(records.length)} validated session
                  record(s) loaded
                  {metadata?.isDemonstrationData
                    ? " (demonstration data)"
                    : ""}
                  . Behavioral signals are processed in pseudonymous
                  batches of {health?.batchSize ?? 20}.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary shrink-0"
                onClick={handleStartAI}
              >
                Analyze data
              </button>
            </section>
          ) : (
            <div className="space-y-6">
              {analysis.isIncomplete && (
                <div
                  role="status"
                  className="surface-card flex flex-wrap items-center justify-between gap-3 border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>
                      Incomplete analysis: processed{" "}
                      {formatNumber(
                        analysis.processedRecords ??
                          analysis.totalCustomers
                      )}{" "}
                      of{" "}
                      {formatNumber(
                        analysis.expectedRecords ?? records.length
                      )}{" "}
                      sessions.{" "}
                      {analysis.missingSessions &&
                      analysis.missingSessions.length > 0
                        ? `${analysis.missingSessions.length} session(s) were not matched.`
                        : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleStartAI}
                  >
                    Retry full dataset
                  </button>
                </div>
              )}

              {/* OVERVIEW TAB */}
              {activeTab === "Overview" && (
                <>
                  <div className="stats-grid">
                    <StatCard
                      title="Customers analyzed"
                      value={formatNumber(analysis.totalCustomers)}
                      description={
                        metadata?.isDemonstrationData
                          ? "Demonstration dataset sessions"
                          : "Uploaded CSV sessions"
                      }
                      accentColor="#2563eb"
                    />
                    <StatCard
                      title="Average risk score"
                      value={`${analysis.averageRisk}/100`}
                      description="AI-estimated risk indicator"
                      accentColor="#d97706"
                    />
                    <StatCard
                      title="High-risk customers"
                      value={formatNumber(
                        analysis.highRiskCustomers
                      )}
                      description="Sessions scoring 60 or above"
                      accentColor="#dc2626"
                    />
                    <StatCard
                      title="Recovery candidates"
                      value={formatNumber(
                        analysis.recoveryCandidates
                      )}
                      description="Sessions scoring 30 or more"
                      accentColor="#059669"
                    />
                  </div>

                  <div className="dashboard-grid">
                    <RiskDistribution
                      data={analysis.riskDistribution}
                    />
                    <FrictionChart data={analysis.frictionPoints} />
                  </div>

                  <RiskSegmentation
                    segmentation={analysis.riskSegmentation ?? []}
                    sufficiency={
                      analysis.dataSufficiencyDistribution ?? []
                    }
                    uniqueCustomers={analysis.uniqueCustomers}
                    multipleFrictionSessions={
                      analysis.multipleFrictionSessions
                    }
                    highRiskCartValue={analysis.highRiskCartValue}
                  />

                  <FrictionBreakdown
                    items={analysis.frictionBreakdown ?? []}
                  />

                  <AIInsights
                    summary={analysis.summary}
                    recommendations={analysis.recommendations}
                    frictionPoints={analysis.frictionPoints}
                    keyFindings={analysis.keyFindings}
                    rootCauses={analysis.rootCauses}
                    businessImprovements={
                      analysis.businessImprovements
                    }
                    shortTermActions={analysis.shortTermActions}
                    longTermImprovements={analysis.longTermImprovements}
                    operationalRecommendations={
                      analysis.operationalRecommendations
                    }
                    isIncomplete={analysis.isIncomplete}
                    summaryError={analysis.summaryError}
                  />

                  <CustomerTable
                    customers={customers}
                    onSelectCustomer={handleCustomerSelect}
                  />
                </>
              )}

              {/* RISK ANALYSIS TAB */}
              {activeTab === "Risk Analysis" && selectedCustomer && (
                <>
                  <CustomerDetails
                    customers={customers}
                    selectedCustomer={selectedCustomer}
                    onSelectSessionKey={setSelectedSessionKey}
                  />

                  <FrictionBreakdown
                    items={analysis.frictionBreakdown ?? []}
                  />

                  <CustomerTable
                    customers={customers}
                    onSelectCustomer={handleCustomerSelect}
                  />
                </>
              )}

              {/* RECOVERY TAB */}
              {activeTab === "Recovery" && (
                <RecoveryDashboard analysis={analysis} />
              )}

              {/* REPORTS TAB */}
              {activeTab === "Reports" && (
                <div className="space-y-6">
                  <section className="surface-card p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold">
                          Customer journey report
                        </h2>
                        <p className="text-muted mt-0.5 text-xs">
                          {metadata?.fileName ?? "Active dataset"} ·{" "}
                          {metadata?.isDemonstrationData
                            ? "Demonstration data"
                            : "Uploaded CSV"}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handleDownload}
                      >
                        <Download size={15} /> Download JSON report
                      </button>
                    </div>

                    <div className="border-divider mt-5 grid grid-cols-2 divide-y border-t pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                      <div className="py-2 sm:py-0 sm:pr-4">
                        <p className="text-muted text-xs">
                          Customers analyzed
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {formatNumber(analysis.totalCustomers)}
                        </p>
                      </div>
                      <div className="py-2 sm:px-4 sm:py-0">
                        <p className="text-muted text-xs">
                          Average risk score
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {analysis.averageRisk}/100
                        </p>
                      </div>
                      <div className="py-2 sm:px-4 sm:py-0">
                        <p className="text-muted text-xs">
                          High-risk customers
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {formatNumber(analysis.highRiskCustomers)}
                        </p>
                      </div>
                      <div className="py-2 sm:pl-4 sm:py-0">
                        <p className="text-muted text-xs">
                          Recovery candidates
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {formatNumber(analysis.recoveryCandidates)}
                        </p>
                      </div>
                    </div>
                  </section>

                  <AIInsights
                    summary={analysis.summary}
                    recommendations={analysis.recommendations}
                    frictionPoints={analysis.frictionPoints}
                    keyFindings={analysis.keyFindings}
                    rootCauses={analysis.rootCauses}
                    businessImprovements={
                      analysis.businessImprovements
                    }
                    shortTermActions={analysis.shortTermActions}
                    longTermImprovements={analysis.longTermImprovements}
                    operationalRecommendations={
                      analysis.operationalRecommendations
                    }
                    isIncomplete={analysis.isIncomplete}
                    summaryError={analysis.summaryError}
                  />
                </div>
              )}
            </div>
          )}

          {/* FOOTER */}
          <footer className="border-divider text-muted border-t pt-6 text-center text-xs">
            JourneyGuard AI · Customer Journey Analytics
          </footer>
        </main>
      </div>
    </div>
  );
}
