"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { AnalysisResult } from "@/types/analysis";
import { useRecovery } from "@/hooks/useRecovery";
import { formatCurrency, formatNumber } from "@/lib/utils";
import StatCard from "@/components/dashboard/StatCard";
import AIInsights from "@/components/ai/AIInsights";
import RecoveryPriorityChart from "./RecoveryPriorityChart";
import RecoveryStrategyChart from "./RecoveryStrategyChart";
import RecoveryTable from "./RecoveryTable";
import RecoveryDetails from "./RecoveryDetails";
import BusinessImprovements from "./BusinessImprovements";

interface RecoveryDashboardProps {
  analysis: AnalysisResult;
}

export default function RecoveryDashboard({
  analysis,
}: RecoveryDashboardProps) {
  const {
    candidates,
    excludedCount,
    statistics,
    updateActionStatus,
    resetStatuses,
    exportCSV,
    exportJSON,
  } = useRecovery();

  const [selectedSessionId, setSelectedSessionId] = useState("");

  const activeCandidate =
    candidates.find(
      (candidate) => candidate.sessionId === selectedSessionId
    ) || candidates[0];

  return (
    <div className="space-y-6">
      {/* ACTION BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">
            Intelligent recovery center
          </h2>
          <p className="text-muted text-xs">
            Evidence-based intervention eligibility, heuristic priority
            scoring, and local workflow tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={!candidates.length}
            onClick={resetStatuses}
          >
            Reset statuses
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={!candidates.length}
            onClick={exportCSV}
          >
            <Download size={14} /> Export recovery CSV
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!candidates.length}
            onClick={exportJSON}
          >
            <Download size={14} /> Export recovery JSON
          </button>
        </div>
      </div>

      {/* KPI ROW */}
      <div className="stats-grid">
        <StatCard
          title="Eligible recovery candidates"
          value={formatNumber(statistics.totalCandidates)}
          description={`${formatNumber(excludedCount)} session(s) excluded (no major friction or insufficient evidence)`}
          accentColor="#2563eb"
        />
        <StatCard
          title="Urgent interventions"
          value={formatNumber(statistics.urgentInterventions)}
          description="Priority score 80–100"
          accentColor="#dc2626"
        />
        <StatCard
          title="Candidate cart value"
          value={formatCurrency(statistics.associatedCartValue)}
          description="Non-double-counted session cart total"
          accentColor="#059669"
        />
        <StatCard
          title="Cart benchmark"
          value={formatCurrency(statistics.cartBenchmarkUsed)}
          description="75th-percentile normalization reference"
          accentColor="#64748b"
        />
      </div>

      {/* STRATEGY & PRIORITY VISUALIZATIONS */}
      <div className="dashboard-grid">
        <RecoveryPriorityChart statistics={statistics} />
        <RecoveryStrategyChart statistics={statistics} />
      </div>

      {/* PRIORITIZED RECOVERY TABLE */}
      <RecoveryTable
        candidates={candidates}
        selectedSessionId={activeCandidate?.sessionId ?? ""}
        onSelectCandidate={(candidate) =>
          setSelectedSessionId(candidate.sessionId)
        }
        onUpdateStatus={updateActionStatus}
      />

      {/* SELECTED CANDIDATE DETAILS */}
      {activeCandidate && (
        <RecoveryDetails
          candidate={activeCandidate}
          cartBenchmark={statistics.cartBenchmarkUsed}
          onUpdateStatus={updateActionStatus}
        />
      )}

      {/* BUSINESS IMPROVEMENT PLAN & EXECUTIVE SUMMARY */}
      <BusinessImprovements analysis={analysis} />

      <AIInsights
        summary={analysis.summary}
        recommendations={analysis.recommendations}
        frictionPoints={analysis.frictionPoints}
        keyFindings={analysis.keyFindings}
        rootCauses={analysis.rootCauses}
        businessImprovements={analysis.businessImprovements}
        shortTermActions={analysis.shortTermActions}
        longTermImprovements={analysis.longTermImprovements}
        operationalRecommendations={analysis.operationalRecommendations}
        isIncomplete={analysis.isIncomplete}
        summaryError={analysis.summaryError}
      />
    </div>
  );
}
