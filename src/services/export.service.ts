import type {
  RecoveryCandidate,
  RecoveryStatistics,
} from "@/types/recovery";

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Protects exported CSV cells against spreadsheet formula injection
 * (CWE-1236) and escapes quotes/commas per RFC 4180.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";

  const stringValue = String(value);
  const safeValue = FORMULA_INJECTION_PREFIX.test(stringValue)
    ? `'${stringValue}`
    : stringValue;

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
