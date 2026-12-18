import Papa from "papaparse";
import type {
  RecoveryCandidate,
  RecoveryStatistics,
} from "@/types/recovery";
import type { ReportComparison, ReportData } from "@/types/report";

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Protects exported CSV cells against spreadsheet formula injection
 * (CWE-1236) and escapes quotes/commas per RFC 4180.
 */
export function sanitizeFormulaValue(
  value: string | number | boolean | null | undefined
): string {
  if (value === null || value === undefined) return "";

  const stringValue = String(value);
  return FORMULA_INJECTION_PREFIX.test(stringValue)
    ? `'${stringValue}`
    : stringValue;
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";

  const safeValue = sanitizeFormulaValue(value);

  if (
    safeValue.includes(",") ||
    safeValue.includes('"') ||
    safeValue.includes("\n") ||
    safeValue.includes("\r")
  ) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  return safeValue;
}

export function exportRecoveryCSV(
  candidates: RecoveryCandidate[]
): string {
  const headers = [
    "session_id",
    "customer_id",
    "risk_score",
    "friction_category",
    "recovery_priority",
    "priority_score",
    "recommended_action",
    "supporting_explanation",
    "action_status",
  ];

  const rows = candidates.map((candidate) =>
    [
      candidate.sessionId,
      candidate.customerId,
      candidate.riskScore,
      candidate.primaryFrictionLabel,
      candidate.recoveryPriority,
      candidate.priorityScore,
      candidate.primaryAction,
      candidate.explanation,
      candidate.actionStatus,
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

export function exportRecoveryJSON(
  candidates: RecoveryCandidate[],
  statistics: RecoveryStatistics
): string {
  const payload = {
    project: "JourneyGuard AI",
    exportType: "Recovery Recommendations",
    note: "Action statuses reflect local prototype workflow states; no external messages or interventions were executed.",
    generatedAt: new Date().toISOString(),
    statistics,
    candidates: candidates.map((candidate) => ({
      sessionId: candidate.sessionId,
      customerId: candidate.customerId,
      riskScore: candidate.riskScore,
      riskClassification: candidate.riskClassification,
      cartValue: candidate.cartValue,
      frictionCategory: candidate.primaryFriction,
      frictionLabel: candidate.primaryFrictionLabel,
      recoveryPriority: candidate.recoveryPriority,
      priorityScore: candidate.priorityScore,
      recommendedAction: candidate.primaryAction,
      supportingExplanation: candidate.explanation,
      actionStatus: candidate.actionStatus,
      recommendations: candidate.recommendations,
    })),
  };

  return JSON.stringify(payload, null, 2);
}

export function triggerFileDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function unparseSafeCsv(rows: Record<string, unknown>[]): string {
  const sanitizedRows = rows.map((row) => {
    const out: Record<string, string | number> = {};
    for (const [key, val] of Object.entries(row)) {
      if (typeof val === "number" && Number.isFinite(val)) {
        out[key] = val;
      } else {
        out[key] = sanitizeFormulaValue(
          val as string | number | boolean | null | undefined
        );
      }
    }
    return out;
  });

  // Prefix with UTF-8 BOM for clean Excel UTF-8 handling
  return `\uFEFF${Papa.unparse(sanitizedRows, { quotes: false })}`;
}

export function exportSessionsCSV(report: ReportData): string {
  const rows = report.customerRiskRows.map((row) => ({
    session_id: row.sessionId,
    customer_id: row.customerId,
    ml_abandonment_probability:
      row.mlProbability !== null ? row.mlProbability.toFixed(4) : "",
    risk_score: row.riskScore,
    risk_classification: row.riskClassification,
    cart_value_inr: row.cartValue ?? "",
    primary_friction: row.primaryFriction,
    detected_frictions: row.frictionPoints.join("; "),
    behavioral_evidence: row.evidence.join("; "),
    recovery_priority: row.recoveryPriority,
    recovery_recommendation: row.recoveryRecommendation,
  }));

  return unparseSafeCsv(rows);
}

export function exportHighRiskSessionsCSV(report: ReportData): string {
  const highRiskRows = report.customerRiskRows.filter(
    (row) =>
      row.riskClassification === "High" ||
      row.riskClassification === "Critical"
  );

  const rows = highRiskRows.map((row) => ({
    session_id: row.sessionId,
    customer_id: row.customerId,
    ml_abandonment_probability:
      row.mlProbability !== null ? row.mlProbability.toFixed(4) : "",
    risk_score: row.riskScore,
    risk_classification: row.riskClassification,
    cart_value_inr: row.cartValue ?? "",
    primary_friction: row.primaryFriction,
    detected_frictions: row.frictionPoints.join("; "),
    behavioral_evidence: row.evidence.join("; "),
    recovery_recommendation: row.recoveryRecommendation,
  }));

  return unparseSafeCsv(rows);
}

export function exportFrictionAnalysisCSV(report: ReportData): string {
  const rows = report.frictionAnalysis.items.map((item) => ({
    friction_category: item.category,
    friction_label: item.label,
    affected_sessions: item.affectedSessions,
    percentage_of_sessions: item.percentageOfSessions,
    critical_severity_count: item.severityDistribution.Critical,
    high_severity_count: item.severityDistribution.High,
    medium_severity_count: item.severityDistribution.Medium,
    low_severity_count: item.severityDistribution.Low,
    associated_cart_value_inr: item.associatedCartValue,
    average_risk_score: item.averageRiskScore,
    likely_root_cause: item.likelyRootCause,
    recommended_improvement: item.suggestedImprovement,
  }));

  return unparseSafeCsv(rows);
}

export function exportReportRecoveryCSV(report: ReportData): string {
  const rows = report.recoveryStrategy.candidates.map((c) => ({
    session_id: c.sessionId,
    customer_id: c.customerId,
    risk_score: c.riskScore,
    risk_classification: c.riskClassification,
    cart_value_inr: c.cartValue ?? "",
    recovery_priority: c.recoveryPriority,
    priority_score: c.priorityScore,
    primary_friction: c.primaryFriction,
    recommended_action: c.recommendedAction,
    action_rationale: c.actionRationale,
    action_status: c.actionStatus,
  }));

  return unparseSafeCsv(rows);
}

export function exportComparisonCSV(
  comparison: ReportComparison
): string {
  const rows = comparison.metrics.map((m) => ({
    previous_dataset: comparison.previousEntry.datasetName,
    current_dataset: comparison.currentEntry.datasetName,
    metric: m.label,
    previous_value: m.previousValue,
    current_value: m.currentValue,
    absolute_difference: m.absoluteDiff,
    percentage_point_difference: m.percentagePointDiff ?? "",
    relative_percent_change: m.relativePercentChange ?? "",
  }));

  return unparseSafeCsv(rows);
}

export function exportReportJSON(report: ReportData): string {
  const payload = {
    schemaVersion: report.metadata.schemaVersion,
    project: "JourneyGuard AI",
    metadata: {
      reportId: report.metadata.reportId,
      title: report.metadata.title,
      reportType: report.metadata.reportType,
      generatedAt: report.metadata.generatedAt,
      datasetName: report.metadata.datasetName,
      datasetSource: report.metadata.datasetSource,
      isDemonstrationData: report.metadata.isDemonstrationData,
      analysisTimestamp: report.metadata.analysisTimestamp,
      analysisMode: report.metadata.analysisMode,
      mlModelVersion: report.metadata.mlModelVersion,
      mlStatus: report.metadata.mlStatus,
      geminiStatus: report.metadata.geminiStatus,
    },
    aggregateStatistics: {
      kpis: report.kpis,
      riskDistribution: report.riskDistribution,
      riskSegmentation: report.riskSegmentation,
    },
    financialRiskEstimates: report.financialRisk,
    frictionAnalysis: report.frictionAnalysis,
    aiInsights: report.executiveSummary,
    recoveryRecommendations: report.recoveryStrategy,
    validatedCustomerPredictions: report.options.includeCustomerDetails
      ? report.customerRiskRows
      : [],
    modelEvaluationMetrics: report.options.includeMlMetrics
      ? report.mlEvaluation
      : null,
    limitations: report.limitations,
  };

  return JSON.stringify(payload, null, 2);
}
