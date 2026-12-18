import type { AnalysisResult, Customer } from "@/types/analysis";
import type { FrictionCategory, FrictionSeverity } from "@/types/friction";
import type {
  FeatureImportanceItem,
  FeatureSchemaMetadata,
  ModelMetadataResponse,
  ModelMetricsData,
  ModelMetricsResponse,
} from "@/types/model";
import type { RecoveryCandidate } from "@/types/recovery";
import type {
  ReportCustomerRow,
  ReportData,
  ReportFrictionRow,
  ReportOptions,
  ReportRecoveryRow,
} from "@/types/report";
import { formatFrictionLabel } from "@/lib/friction";
import { buildReportSectionsList } from "@/lib/report-templates";
import { formatReportDateSlug } from "@/lib/report-utils";
import { calculateRevenueRiskSummary } from "@/lib/revenue-calculator";
import { buildRecoveryCandidates } from "@/services/recovery.service";

export interface ReportSourceSnapshot {
  analysisId: string | null;
  datasetName: string;
  datasetSource: string;
  isDemonstrationData: boolean;
  analysisTimestamp: string;
  analysis: AnalysisResult;
  recoveryCandidates?: RecoveryCandidate[];
}

export interface ModelEvaluationBundle {
  available: boolean;
  error?: string;
  evaluation: ModelMetricsData | null;
  featureImportance: FeatureImportanceItem[];
  schema: FeatureSchemaMetadata | null;
}

/**
 * Fetches persisted model evaluation metrics and metadata from existing API routes.
 * Never fabricates metrics if artifacts are missing.
 */
export async function fetchModelEvaluationBundle(): Promise<ModelEvaluationBundle> {
  try {
    const [metricsRes, metadataRes] = await Promise.all([
      fetch("/api/model/metrics"),
      fetch("/api/model/metadata"),
    ]);

    let evaluation: ModelMetricsData | null = null;
    let featureImportance: FeatureImportanceItem[] = [];
    let schema: FeatureSchemaMetadata | null = null;
    const errors: string[] = [];

    if (metricsRes.ok) {
      const metricsJson = (await metricsRes.json()) as ModelMetricsResponse;
      evaluation = metricsJson.evaluation ?? null;
      featureImportance = metricsJson.featureImportance ?? [];
    } else {
      errors.push("Model evaluation metrics are unavailable.");
    }

    if (metadataRes.ok) {
      const metadataJson =
        (await metadataRes.json()) as ModelMetadataResponse;
      schema = metadataJson.schema ?? null;
    } else {
      errors.push("Model feature schema metadata is unavailable.");
    }

    return {
      available: evaluation !== null,
      error: errors.length ? errors.join(" ") : undefined,
      evaluation,
      featureImportance,
      schema,
    };
  } catch (err) {
    return {
      available: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to load ML model evaluation artifacts.",
      evaluation: null,
      featureImportance: [],
      schema: null,
    };
  }
}

function buildFrictionRows(
  analysis: AnalysisResult
): ReportFrictionRow[] {
  const customers = analysis.customers;
  const breakdown = analysis.frictionBreakdown ?? [];

  return breakdown
    .filter((item) => item.category !== "NO_MAJOR_FRICTION")
    .map((item) => {
      const severityDistribution: Record<FrictionSeverity, number> = {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0,
      };

      let associatedCartValue = 0;
      const evidenceSet = new Set<string>();
      const rootCauseCounts = new Map<string, number>();

      for (const customer of customers) {
        const categories = customer.frictionPoints ?? [];
        const hasCategory =
          categories.includes(item.category) ||
          customer.primaryFriction === item.category;

        if (!hasCategory) continue;

        if (
          typeof customer.cartValue === "number" &&
          Number.isFinite(customer.cartValue) &&
          customer.cartValue >= 0
        ) {
          associatedCartValue += customer.cartValue;
        }

        const matchedDetail = customer.frictionDetails?.find(
          (d) => d.category === item.category
        );
        const severity: FrictionSeverity =
          matchedDetail?.severity ?? customer.riskLevel ?? "Medium";
        severityDistribution[severity] += 1;

        for (const ev of customer.evidence ?? []) {
          if (evidenceSet.size < 4 && ev.trim()) {
            evidenceSet.add(ev.trim());
          }
        }

        const cause = customer.rootCause?.trim();
        if (cause) {
          rootCauseCounts.set(
            cause,
            (rootCauseCounts.get(cause) ?? 0) + 1
          );
        }
      }

      let topRootCause = "Behavioral telemetry indicates recurring friction.";
      let topCount = 0;
      for (const [cause, count] of rootCauseCounts.entries()) {
        if (count > topCount) {
          topCount = count;
          topRootCause = cause;
        }
      }

      return {
        category: item.category as FrictionCategory,
        label: item.label || formatFrictionLabel(item.category),
        affectedSessions: item.affectedSessions,
        percentageOfSessions: item.percentageOfSessions,
        severityDistribution,
        associatedCartValue: Math.round(associatedCartValue),
        averageRiskScore: item.averageRiskScore,
        evidenceExamples: Array.from(evidenceSet),
        likelyRootCause: topRootCause,
        suggestedImprovement: item.suggestedImprovement,
      };
    });
}

function mapCustomerToReportRow(
  customer: Customer
): ReportCustomerRow {
  const classification =
    customer.riskClassification ?? customer.riskLevel;
  const frictionLabels = (customer.frictionPoints ?? [])
    .filter((f) => f !== "NO_MAJOR_FRICTION")
    .map((f) => formatFrictionLabel(f));

  return {
    sessionId: customer.sessionId ?? customer.id,
    customerId: customer.id,
    mlProbability:
      typeof customer.mlProbability === "number" &&
      Number.isFinite(customer.mlProbability)
        ? customer.mlProbability
        : null,
    riskScore: customer.riskScore,
    riskClassification: classification,
    cartValue:
      typeof customer.cartValue === "number" &&
      Number.isFinite(customer.cartValue)
        ? customer.cartValue
        : null,
    primaryFriction: customer.primaryFriction
      ? formatFrictionLabel(customer.primaryFriction)
      : customer.friction,
    frictionPoints:
      frictionLabels.length > 0 ? frictionLabels : [customer.friction],
    evidence: customer.evidence ?? [],
    recoveryRecommendation: customer.recovery,
    recoveryPriority: customer.recoveryPriority ?? customer.riskLevel,
  };
}

function mapRecoveryToReportRow(
  candidate: RecoveryCandidate
): ReportRecoveryRow {
  return {
    sessionId: candidate.sessionId,
    customerId: candidate.customerId,
    riskScore: candidate.riskScore,
    riskClassification: candidate.riskClassification,
    cartValue: candidate.cartValue,
    recoveryPriority: candidate.recoveryPriority,
    priorityScore: candidate.priorityScore,
    primaryFriction: candidate.primaryFrictionLabel,
    recommendedAction: candidate.primaryAction,
    actionRationale: candidate.explanation,
    actionStatus: candidate.actionStatus,
  };
}

/**
 * Converts an existing validated analysis snapshot into structured ReportData
 * without rerunning ML inference or Gemini API calls.
 */
export function buildReportData(
  source: ReportSourceSnapshot,
  options: ReportOptions,
  mlBundle?: ModelEvaluationBundle
): ReportData {
  const now = new Date();
  const { analysis } = source;

  const recoveryList =
    source.recoveryCandidates ??
    buildRecoveryCandidates(analysis.customers).eligibleCandidates;

  const recoverySessionIds = new Set(
    recoveryList.map((candidate) => candidate.sessionId)
  );

  const financialRisk = calculateRevenueRiskSummary(
    analysis.customers,
    recoverySessionIds
  );

  const allowedRiskSet = new Set(options.riskFilters);
  const filteredCustomers = analysis.customers
    .filter((customer) => {
      const cls = customer.riskClassification ?? customer.riskLevel;
      return allowedRiskSet.size === 0 || allowedRiskSet.has(cls);
    })
    .map(mapCustomerToReportRow);

  const uniqueCustomerCount =
    analysis.uniqueCustomers ??
    new Set(analysis.customers.map((c) => c.id)).size;

  const criticalCount =
    analysis.criticalRiskCustomers ??
    analysis.customers.filter(
      (c) => (c.riskClassification ?? c.riskLevel) === "Critical"
    ).length;

  const highCount = analysis.customers.filter(
    (c) => (c.riskClassification ?? c.riskLevel) === "High"
  ).length;

  const aiUnavailable =
    analysis.geminiStatus === "unavailable" || !analysis.summary?.trim();

  const limitations: string[] = [
    "ML abandonment probabilities are produced by a Random Forest model trained on synthetic customer journey data and do not establish verified real-world accuracy.",
    "Risk bands (Low 0-29, Medium 30-59, High 60-79, Critical 80-100) are prototype indicators; probability estimates are not calibrated.",
    "Financial exposure figures represent model-estimated cart value at risk (cart value x ML probability), not confirmed revenue loss.",
    "Recovery action statuses represent local workflow planning states; no automated customer outreach or revenue recovery is claimed.",
  ];

  if (source.isDemonstrationData) {
    limitations.unshift(
      "This report is generated from a synthetic demonstration dataset rather than live production customer telemetry."
    );
  }

  if (analysis.isIncomplete) {
    limitations.push(
      `Analysis is marked incomplete (${analysis.processedRecords ?? analysis.customers.length} of ${analysis.expectedRecords ?? analysis.customers.length} sessions processed).`
    );
  }

  if (financialRisk.missingPredictionCount > 0) {
    limitations.push(
      `${financialRisk.missingPredictionCount} session(s) lack ML probability values and are excluded from probability-weighted exposure rather than treated as zero risk.`
    );
  }

  return {
    metadata: {
      reportId: `RPT-${formatReportDateSlug(now)}-${Math.random()
        .toString(36)
        .slice(2, 7)
        .toUpperCase()}`,
      schemaVersion: "1.0.0",
      title: options.customTitle.trim() || "JourneyGuard AI Report",
      reportType: options.reportType,
      generatedAt: now.toISOString(),
      generatedDate: formatReportDateSlug(now),
      datasetName: source.datasetName,
      datasetSource: source.datasetSource,
      isDemonstrationData: source.isDemonstrationData,
      analysisTimestamp: source.analysisTimestamp,
      analysisId: source.analysisId,
      analysisMode: analysis.analysisMode ?? "hybrid-ml-ai",
      mlModelVersion: analysis.mlModelVersion ?? "rf-v1.0.0-onnx",
      mlStatus: analysis.mlStatus ?? "completed",
      geminiStatus: analysis.geminiStatus ?? "completed",
      geminiError: analysis.geminiError,
    },
    options,
    sections: buildReportSectionsList(options),
    kpis: {
      totalSessions: analysis.totalCustomers,
      uniqueCustomers: uniqueCustomerCount,
      averageRiskScore: analysis.averageRisk,
      highRiskSessions: highCount,
      criticalRiskSessions: criticalCount,
      highAndCriticalSessions: highCount + criticalCount,
      recoveryCandidatesCount: recoveryList.length,
      multipleFrictionSessions: analysis.multipleFrictionSessions ?? 0,
      insufficientDataSessions: analysis.insufficientDataSessions ?? 0,
    },
    executiveSummary: {
      aiSummary: aiUnavailable
        ? "Generative AI narrative summary is unavailable for this snapshot. Quantitative ML risk scores, friction detection, and financial exposure metrics remain intact."
        : analysis.summary,
      keyFindings: analysis.keyFindings ?? [],
      rootCauses: analysis.rootCauses ?? [],
      recommendations: analysis.recommendations ?? [],
      businessImprovements: analysis.businessImprovements ?? [],
      shortTermActions: analysis.shortTermActions ?? [],
      longTermImprovements: analysis.longTermImprovements ?? [],
      operationalRecommendations:
        analysis.operationalRecommendations ?? [],
      geminiStatus: analysis.geminiStatus,
      geminiError: analysis.geminiError ?? analysis.summaryError,
    },
    financialRisk,
    riskDistribution: analysis.riskDistribution ?? [],
    riskSegmentation: analysis.riskSegmentation ?? [],
    frictionAnalysis: {
      overlapNotice:
        "Sessions may exhibit multiple friction categories simultaneously; percentages and session counts can overlap across categories.",
      items: buildFrictionRows(analysis),
    },
    customerRiskRows: filteredCustomers,
    totalCustomersBeforeFilter: analysis.customers.length,
    recoveryStrategy: {
      workflowNotice:
        "Recommended recovery actions represent suggested interventions and local review statuses, not completed recoveries or realized revenue.",
      candidates: recoveryList.map(mapRecoveryToReportRow),
      businessImprovements: analysis.businessImprovements ?? [],
    },
    mlEvaluation: mlBundle ?? {
      available: false,
      error: "Model evaluation metrics were not loaded.",
      evaluation: null,
      featureImportance: [],
      schema: null,
    },
    limitations,
  };
}
