import { formatFrictionLabel } from "@/lib/friction";
import { calculateRevenueRiskSummary } from "@/lib/revenue-calculator";
import { compareAnalysisSnapshots } from "@/services/comparison.service";
import { listAnalysisHistory } from "@/services/history.service";
import { buildRecoveryCandidates } from "@/services/recovery.service";
import type { AnalysisResult, Customer } from "@/types/analysis";
import type { DatasetMetadata } from "@/types/dataset";
import type { RecoveryCandidate } from "@/types/recovery";
import type { ContextHeader, MaxToolName } from "@/types/chat";

export interface LocalWorkspaceContext {
  currentPage: string;
  analysis: AnalysisResult | null;
  datasetMeta: DatasetMetadata | null;
  datasetRecordCount: number;
  activeHistoryId: string | null;
  recoveryCandidates: RecoveryCandidate[];
}

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview Dashboard",
  "/upload": "Upload & Analyze",
  "/journeys": "Customer Journeys",
  "/friction": "Friction Analytics",
  "/insights": "AI Insights",
  "/recovery": "Recovery Center",
  "/model": "ML Model Performance",
  "/history": "Analysis History",
  "/reports": "Reports",
};

export function buildContextHeader(
  ctx: LocalWorkspaceContext,
  historyCount: number
): ContextHeader {
  return {
    currentPage: ctx.currentPage || "/",
    currentPageTitle: PAGE_TITLES[ctx.currentPage] ?? "Workspace",
    hasActiveDataset: ctx.datasetRecordCount > 0 || Boolean(ctx.analysis),
    hasActiveAnalysis: Boolean(ctx.analysis),
    datasetName: ctx.datasetMeta?.fileName ?? null,
    sessionCount: ctx.analysis?.totalCustomers ?? ctx.datasetRecordCount,
    isDemonstrationData: Boolean(ctx.datasetMeta?.isDemonstrationData),
    mlModelVersion: ctx.analysis?.mlModelVersion ?? null,
    analysisId: ctx.activeHistoryId,
    historyCount,
  };
}

function findMatchingCustomers(
  customers: Customer[],
  identifier: string
): Customer[] {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return [];

  return customers.filter(
    (c) =>
      (c.sessionId ?? "").toLowerCase() === normalized ||
      c.id.toLowerCase() === normalized
  );
}

function sanitizeCustomerSummary(customer: Customer) {
  return {
    sessionId: customer.sessionId ?? customer.id,
    customerId: customer.id,
    cartValueInr: customer.cartValue,
    paymentFailures: customer.paymentFailures,
    deliveryChargeInr: customer.deliveryCharge,
    checkoutAttempts: customer.checkoutAttempts,
    productComparisons: customer.productComparisons,
    sessionDurationSec: customer.sessionDuration ?? null,
    productsViewed: customer.productsViewed ?? null,
    searchCount: customer.searchCount ?? null,
    checkoutDurationSec: customer.checkoutDuration ?? null,
    mlPredictedClass: customer.mlPredictedClass ?? null,
    mlProbability: customer.mlProbability ?? null,
    mlModelVersion: customer.mlModelVersion ?? null,
    riskScore: customer.riskScore,
    riskClassification: customer.riskClassification ?? customer.riskLevel,
    dataSufficiency: customer.dataSufficiency ?? null,
    primaryFriction: customer.primaryFriction
      ? formatFrictionLabel(customer.primaryFriction)
      : customer.friction,
    frictionPoints: (customer.frictionPoints ?? []).map(formatFrictionLabel),
    evidence: customer.evidence ?? [],
    rootCause: customer.rootCause ?? null,
    recoveryRecommendation: customer.recovery,
    recoveryPriority: customer.recoveryPriority ?? customer.riskLevel,
    // Raw customerFeedback is intentionally excluded to prevent PII leakage and prompt injection
  };
}

/**
 * Executes a validated read-only client-context tool and returns only
 * the relevant sanitized slice instead of the full dataset.
 */
export async function executeClientContextTool(
  name: MaxToolName,
  args: Record<string, unknown>,
  ctx: LocalWorkspaceContext
): Promise<Record<string, unknown>> {
  if (name === "compareAnalyses") {
    const history = await listAnalysisHistory();
    if (history.length < 2) {
      return {
        available: false,
        snapshotCount: history.length,
        availableSnapshots: history.map((h) => ({
          id: h.id,
          datasetName: h.datasetName,
          createdAt: h.createdAt,
          sessionCount: h.sessionCount,
          mlModelVersion: h.mlModelVersion,
        })),
        message:
          "At least two saved analysis snapshots in IndexedDB history are required for comparison.",
      };
    }

    const prevId =
      typeof args.previousId === "string" && args.previousId
        ? args.previousId
        : history[1].id;
    const currId =
      typeof args.currentId === "string" && args.currentId
        ? args.currentId
        : history[0].id;

    const prevEntry = history.find((h) => h.id === prevId) ?? history[1];
    const currEntry = history.find((h) => h.id === currId) ?? history[0];

    const comparison = compareAnalysisSnapshots(prevEntry, currEntry);
    return {
      available: true,
      comparison,
    };
  }

  const analysis = ctx.analysis;
  if (!analysis) {
    return {
      available: false,
      message:
        "No active dataset analysis is currently loaded. Ask the user to upload or load a sample dataset on /upload and run analysis, or select a snapshot from /history.",
    };
  }

  switch (name) {
    case "getAnalysisSummary": {
      return {
        available: true,
        datasetName: ctx.datasetMeta?.fileName ?? "Active session dataset",
        isDemonstrationData: Boolean(ctx.datasetMeta?.isDemonstrationData),
        mlModelVersion: analysis.mlModelVersion ?? "rf-v1.0.0-onnx",
        mlStatus: analysis.mlStatus ?? "completed",
        geminiStatus: analysis.geminiStatus ?? "completed",
        totalSessions: analysis.totalCustomers,
        uniqueCustomers: analysis.uniqueCustomers ?? null,
        averageRiskScore: analysis.averageRisk,
        highRiskSessions: analysis.highRiskCustomers,
        criticalRiskSessions: analysis.criticalRiskCustomers ?? 0,
        recoveryCandidates: analysis.recoveryCandidates,
        multipleFrictionSessions: analysis.multipleFrictionSessions ?? 0,
        insufficientDataSessions: analysis.insufficientDataSessions ?? 0,
        riskDistribution: analysis.riskDistribution,
        topFrictionPoints: analysis.frictionPoints,
        executiveSummary: analysis.summary,
        keyFindings: analysis.keyFindings ?? [],
        recommendations: analysis.recommendations,
        businessImprovements: analysis.businessImprovements ?? [],
      };
    }

    case "getCustomerDetails": {
      const identifier = String(args.identifier ?? "");
      const matches = findMatchingCustomers(analysis.customers, identifier);
      if (!matches.length) {
        return {
          found: false,
          identifier,
          message: `No session or customer matched "${identifier}" in the active analysis of ${analysis.totalCustomers} sessions.`,
        };
      }
      return {
        found: true,
        matchCount: matches.length,
        records: matches.slice(0, 5).map(sanitizeCustomerSummary),
      };
    }

    case "getCustomerRisk": {
      const identifier = String(args.identifier ?? "");
      const matches = findMatchingCustomers(analysis.customers, identifier);
      if (!matches.length) {
        return {
          found: false,
          identifier,
          message: `No session or customer matched "${identifier}" in the active analysis.`,
        };
      }
      return {
        found: true,
        calibrationNotice:
          "Risk bands (Low 0-29, Medium 30-59, High 60-79, Critical 80-100) are prototype indicators; probabilities are not calibrated.",
        records: matches.slice(0, 5).map((c) => ({
          sessionId: c.sessionId ?? c.id,
          customerId: c.id,
          mlProbability: c.mlProbability ?? null,
          mlPredictedClass: c.mlPredictedClass ?? null,
          mlModelVersion: c.mlModelVersion ?? analysis.mlModelVersion ?? null,
          riskScore: c.riskScore,
          riskClassification: c.riskClassification ?? c.riskLevel,
          dataSufficiency: c.dataSufficiency ?? null,
          evidence: c.evidence ?? [],
          explanation: c.explanation,
        })),
      };
    }

    case "getHighRiskCustomers": {
      const limit =
        typeof args.limit === "number"
          ? Math.min(25, Math.max(1, args.limit))
          : 10;
      const filter =
        typeof args.classification === "string" ? args.classification : "All";

      const filtered = analysis.customers
        .filter((c) => {
          const cls = c.riskClassification ?? c.riskLevel;
          if (filter === "Critical") return cls === "Critical";
          if (filter === "High") return cls === "High";
          return cls === "High" || cls === "Critical";
        })
        .sort((a, b) => {
          if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
          return (b.cartValue ?? 0) - (a.cartValue ?? 0);
        });

      return {
        available: true,
        totalMatching: filtered.length,
        returnedCount: Math.min(limit, filtered.length),
        sessions: filtered.slice(0, limit).map(sanitizeCustomerSummary),
      };
    }

    case "getFrictionAnalytics": {
      const categoryFilter =
        typeof args.category === "string"
          ? args.category.trim().toUpperCase()
          : "";
      const breakdown = analysis.frictionBreakdown ?? [];
      const items = categoryFilter
        ? breakdown.filter(
            (item) =>
              item.category.toUpperCase() === categoryFilter ||
              item.label.toUpperCase().includes(categoryFilter)
          )
        : breakdown;

      return {
        available: true,
        overlapNotice:
          "Friction categories can overlap because a single customer session may exhibit multiple friction types.",
        totalSessions: analysis.totalCustomers,
        multipleFrictionSessions: analysis.multipleFrictionSessions ?? 0,
        categories: items,
      };
    }

    case "getRecoveryRecommendations": {
      const limit =
        typeof args.limit === "number"
          ? Math.min(25, Math.max(1, args.limit))
          : 10;
      const priorityFilter =
        typeof args.priority === "string" ? args.priority : undefined;

      const candidates =
        ctx.recoveryCandidates.length > 0
          ? ctx.recoveryCandidates
          : buildRecoveryCandidates(analysis.customers).eligibleCandidates;

      const filtered = priorityFilter
        ? candidates.filter((c) => c.recoveryPriority === priorityFilter)
        : candidates;

      return {
        available: true,
        workflowNotice:
          "Actions and statuses reflect suggested recovery plans and local review statuses, not completed recoveries or realized revenue.",
        totalEligibleCandidates: filtered.length,
        returnedCount: Math.min(limit, filtered.length),
        candidates: filtered.slice(0, limit).map((c) => ({
          sessionId: c.sessionId,
          customerId: c.customerId,
          riskScore: c.riskScore,
          riskClassification: c.riskClassification,
          cartValueInr: c.cartValue,
          recoveryPriority: c.recoveryPriority,
          priorityScore: c.priorityScore,
          primaryFriction: c.primaryFrictionLabel,
          recommendedAction: c.primaryAction,
          actionRationale: c.explanation,
          actionStatus: c.actionStatus,
        })),
        businessImprovements: analysis.businessImprovements ?? [],
      };
    }

    case "getFinancialRisk": {
      const candidates =
        ctx.recoveryCandidates.length > 0
          ? ctx.recoveryCandidates
          : buildRecoveryCandidates(analysis.customers).eligibleCandidates;
      const summary = calculateRevenueRiskSummary(
        analysis.customers,
        new Set(candidates.map((c) => c.sessionId))
      );
      return {
        available: true,
        ...summary,
      };
    }

    default:
      return {
        available: false,
        message: `Tool "${name}" must be executed on the server.`,
      };
  }
}
