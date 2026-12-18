import type { AnalysisResult, Customer } from "@/types/analysis";
import type {
  AISessionAnalysis,
  AISummaryResponse,
  AggregatedStatistics,
  AnalysisProgressState,
  AnalyzeBatchResponse,
} from "@/types/ai";
import type { CustomerJourneyRecord } from "@/types/dataset";
import type { MLSessionPrediction } from "@/types/prediction";
import {
  createBatches,
  RetryableRequestError,
  withRetry,
} from "@/lib/batch";
import {
  formatFrictionLabel,
  normalizeFrictionCategories,
} from "@/lib/friction";
import {
  assessRecordDataSufficiency,
  classifyRisk,
  classifyRiskLevel,
} from "@/lib/risk";
import { calculateStatistics } from "@/lib/statistics";
import {
  aiBatchResponseSchema,
  aiSummaryResponseSchema,
  sanitizeRecordsForAI,
} from "@/lib/validation";
import { predictWithML } from "@/services/ml.service";

export function validateAIResponse(
  payload: unknown,
  expectedSessionIds: string[]
): {
  matched: AISessionAnalysis[];
  missingSessions: string[];
  duplicateSessions: string[];
  unexpectedSessions: string[];
} {
  const parsed = aiBatchResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(
      `Invalid AI response payload: ${parsed.error.issues[0]?.message ?? "Schema error"}`
    );
  }

  const expectedSet = new Set(expectedSessionIds);
  const seen = new Set<string>();
  const matched: AISessionAnalysis[] = [];
  const duplicateSessions: string[] = [];
  const unexpectedSessions: string[] = [];

  for (const item of parsed.data) {
    if (!expectedSet.has(item.sessionId)) {
      unexpectedSessions.push(item.sessionId);
      continue;
    }

    if (seen.has(item.sessionId)) {
      duplicateSessions.push(item.sessionId);
      continue;
    }

    seen.add(item.sessionId);
    const score = Math.max(0, Math.min(100, Math.round(item.riskScore)));
    const recoveryPriority = classifyRiskLevel(score);
    const normalized = normalizeFrictionCategories(
      item.primaryFriction,
      item.frictionPoints,
      item.frictionDetails,
      recoveryPriority
    );

    matched.push({
      sessionId: item.sessionId,
      riskScore: score,
      riskClassification: classifyRisk(score, item.dataSufficiency),
      primaryFriction: normalized.primaryFriction,
      frictionPoints: normalized.frictionPoints,
      frictionDetails: normalized.frictionDetails,
      evidence: item.evidence,
      rootCause: item.rootCause,
      explanation: item.explanation,
      dataSufficiency: item.dataSufficiency,
      recoverySuggestions: item.recoverySuggestions,
      recoveryPriority,
    });
  }

  const missingSessions = expectedSessionIds.filter(
    (id) => !seen.has(id)
  );

  return {
    matched,
    missingSessions,
    duplicateSessions,
    unexpectedSessions,
  };
}

export interface AnalyzeDatasetOptions {
  batchSize?: number;
  isDemoData?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: AnalysisProgressState) => void;
  onStatusChange?: (
    phase: "predicting" | "analyzing" | "summarizing"
  ) => void;
}

function buildMLOnlyCustomer(
  original: CustomerJourneyRecord,
  mlPred: MLSessionPrediction
): Customer {
  const sufficiency = assessRecordDataSufficiency(original);
  const riskScore = mlPred.riskScore;
  const riskLevel = classifyRiskLevel(riskScore);
  const riskClassification = classifyRisk(riskScore, sufficiency);

  return {
    id: original.customer_id,
    sessionId: original.session_id,
    sessionDuration: original.session_duration,
    productsViewed: original.products_viewed,
    searchCount: original.search_count,
    cartValue: original.cart_value,
    cartItems: original.cart_items,
    paymentFailures: original.payment_failures,
    deliveryCharge: original.delivery_charge,
    checkoutAttempts: original.checkout_attempts,
    productComparisons: original.product_comparisons,
    deliveryPageViews: original.delivery_page_views,
    checkoutDuration: original.checkout_duration,
    customerFeedback: original.customer_feedback,
    riskScore,
    riskLevel,
    riskClassification,
    mlPredictedClass: mlPred.predictedClass,
    mlProbability: mlPred.abandonmentProbability,
    mlModelVersion: mlPred.modelVersion,
    friction: "AI explanation unavailable",
    primaryFriction: "OTHER",
    frictionPoints: ["OTHER"],
    frictionDetails: [{ category: "OTHER", severity: riskLevel }],
    evidence: [
      `ONNX Random Forest abandonment probability: ${(mlPred.abandonmentProbability * 100).toFixed(1)}% (risk score ${riskScore}/100).`,
    ],
    rootCause: "Gemini AI explanation unavailable for this session.",
    dataSufficiency: sufficiency,
    explanation:
      "ML abandonment risk prediction completed via ONNX Runtime. Contextual Gemini AI friction explanation was unavailable.",
    recovery:
      "Review session behavioral signals manually or retry Gemini AI analysis.",
    recoverySuggestions: [
      "Review session behavioral signals manually or retry Gemini AI analysis.",
    ],
    recoveryPriority: riskLevel,
  };
}

export async function analyzeDataset(
  records: CustomerJourneyRecord[],
  options: AnalyzeDatasetOptions = {}
): Promise<AnalysisResult> {
  const {
    batchSize = 20,
    isDemoData = false,
    signal,
    onProgress,
    onStatusChange,
  } = options;

  const totalRecords = records.length;

  // Step 2 & 3: Run ONNX ML abandonment predictions first
  onStatusChange?.("predicting");
  const mlResponse = await predictWithML(records, signal);
  const mlBySession = new Map<string, MLSessionPrediction>(
    mlResponse.predictions.map((pred) => [pred.sessionId, pred])
  );

  const batches = createBatches(records, batchSize);
  const totalBatches = batches.length;

  const aiBySession = new Map<string, AISessionAnalysis>();
  const missingSessions: string[] = [];
  const duplicateSessions: string[] = [];
  const unexpectedSessions: string[] = [];
  let failedBatches = 0;
  let geminiFatalError: string | undefined;

  onStatusChange?.("analyzing");
  onProgress?.({
    totalRecords,
    processedRecords: 0,
    completedBatches: 0,
    totalBatches,
    failedBatches: 0,
    currentBatch: totalBatches > 0 ? 1 : 0,
    percentage: 0,
    missingSessions: [],
    duplicateSessions: [],
    unexpectedSessions: [],
  });

  // Step 4 & 5: Contextual friction & recovery via Gemini (preserving ML risk scores)
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    if (signal?.aborted) {
      throw new DOMException("Analysis cancelled", "AbortError");
    }

    const batch = batches[batchIndex];
    const sanitizedBatch = sanitizeRecordsForAI(batch);
    const expectedIds = sanitizedBatch.map((item) => item.session_id);

    try {
      const batchResult = await withRetry<AnalyzeBatchResponse>(
        async () => {
          const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ records: sanitizedBatch }),
            signal,
          });

          const body = (await response.json().catch(() => ({}))) as {
            error?: string;
            code?: string;
          } & Partial<AnalyzeBatchResponse>;

          if (!response.ok) {
            if (
              body.code === "CONFIG_ERROR" ||
              response.status === 400 ||
              response.status === 401 ||
              response.status === 403 ||
              response.status === 404
            ) {
              throw new Error(
                body.error ||
                  `Request rejected (HTTP ${response.status}).`
              );
            }

            throw new RetryableRequestError(
              body.error ||
                `Batch ${batchIndex + 1} failed (HTTP ${response.status}).`,
              response.status
            );
          }

          return body as AnalyzeBatchResponse;
        },
        {
          maxRetries: 2,
          baseDelayMs: 1000,
          signal,
          isRetryable: (error) =>
            error instanceof RetryableRequestError,
        }
      );

      const reconciliation = validateAIResponse(
        batchResult.results,
        expectedIds
      );

      missingSessions.push(...reconciliation.missingSessions);
      duplicateSessions.push(...reconciliation.duplicateSessions);
      unexpectedSessions.push(...reconciliation.unexpectedSessions);

      for (const aiItem of reconciliation.matched) {
        aiBySession.set(aiItem.sessionId, aiItem);
      }
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === "AbortError"
      ) {
        throw error;
      }

      const message =
        error instanceof Error
          ? error.message
          : "Gemini AI batch analysis failed.";

      failedBatches += 1;
      geminiFatalError = message;
      missingSessions.push(...expectedIds);

      // Non-retryable Gemini error (e.g., missing key / 401 / 403 / 404): stop remaining Gemini batches and preserve ML predictions
      if (!(error instanceof RetryableRequestError)) {
        break;
      }
    }

    const completedBatches = batchIndex + 1;
    onProgress?.({
      totalRecords,
      processedRecords: aiBySession.size,
      completedBatches,
      totalBatches,
      failedBatches,
      currentBatch: Math.min(completedBatches + 1, totalBatches),
      percentage: Math.round((completedBatches / totalBatches) * 100),
      missingSessions: [...missingSessions],
      duplicateSessions: [...duplicateSessions],
      unexpectedSessions: [...unexpectedSessions],
    });
  }

  // Step 6: Combine validated ML predictions (authoritative risk score) + Gemini friction/explanations
  const combinedCustomers: Customer[] = records.map((original) => {
    const mlPred = mlBySession.get(original.session_id);
    if (!mlPred) {
      throw new Error(
        `Missing ML prediction for session ${original.session_id}.`
      );
    }

    const aiItem = aiBySession.get(original.session_id);
    if (!aiItem) {
      return buildMLOnlyCustomer(original, mlPred);
    }

    const deterministicSufficiency =
      assessRecordDataSufficiency(original);
    const finalSufficiency =
      deterministicSufficiency === "Insufficient"
        ? "Insufficient"
        : aiItem.dataSufficiency;

    // ML model owns abandonment prediction & riskScore; Gemini never overwrites it
    const riskScore = mlPred.riskScore;
    const riskLevel = classifyRiskLevel(riskScore);
    const riskClassification = classifyRisk(
      riskScore,
      finalSufficiency
    );

    return {
      id: original.customer_id,
      sessionId: original.session_id,
      sessionDuration: original.session_duration,
      productsViewed: original.products_viewed,
      searchCount: original.search_count,
      cartValue: original.cart_value,
      cartItems: original.cart_items,
      paymentFailures: original.payment_failures,
      deliveryCharge: original.delivery_charge,
      checkoutAttempts: original.checkout_attempts,
      productComparisons: original.product_comparisons,
      deliveryPageViews: original.delivery_page_views,
      checkoutDuration: original.checkout_duration,
      customerFeedback: original.customer_feedback,
      riskScore,
      riskLevel,
      riskClassification,
      mlPredictedClass: mlPred.predictedClass,
      mlProbability: mlPred.abandonmentProbability,
      mlModelVersion: mlPred.modelVersion,
      friction: formatFrictionLabel(aiItem.primaryFriction),
      primaryFriction: aiItem.primaryFriction,
      frictionPoints: aiItem.frictionPoints,
      frictionDetails: aiItem.frictionDetails,
      evidence: aiItem.evidence,
      rootCause: aiItem.rootCause,
      dataSufficiency: finalSufficiency,
      explanation: aiItem.explanation,
      recovery:
        aiItem.recoverySuggestions[0] ??
        "Review session friction and follow up with contextual support.",
      recoverySuggestions: aiItem.recoverySuggestions,
      recoveryPriority: riskLevel,
    };
  });

  const geminiStatus: AnalysisResult["geminiStatus"] =
    aiBySession.size === 0
      ? "unavailable"
      : aiBySession.size < totalRecords || failedBatches > 0
        ? "partial"
        : "completed";

  // Step 7: Calculate all dashboard statistics in TypeScript
  const stats = calculateStatistics(combinedCustomers, {
    expectedRecords: totalRecords,
    missingSessions:
      geminiStatus === "completed" ? missingSessions : [],
    isDemoData,
    analysisMode: "hybrid-ml-ai",
  });

  const baseResult: AnalysisResult = {
    ...stats,
    mlModelVersion: mlResponse.modelVersion,
    mlStatus: "completed",
    geminiStatus,
    geminiError: geminiFatalError,
  };

  if (geminiStatus === "unavailable") {
    return {
      ...baseResult,
      summaryError:
        geminiFatalError ||
        "Gemini AI service was unavailable. ML abandonment risk predictions are preserved.",
    };
  }

  onStatusChange?.("summarizing");

  const summaryPayload: AggregatedStatistics = {
    totalCustomers: stats.totalCustomers,
    averageRisk: stats.averageRisk,
    highRiskCustomers: stats.highRiskCustomers,
    recoveryCandidates: stats.recoveryCandidates,
    riskDistribution: stats.riskDistribution,
    frictionPoints: stats.frictionPoints,
    isIncomplete: Boolean(stats.isIncomplete),
    processedRecords: stats.processedRecords ?? stats.totalCustomers,
    expectedRecords: stats.expectedRecords ?? totalRecords,
    isDemonstrationData: isDemoData,
  };

  try {
    const summaryResult = await withRetry<AISummaryResponse>(
      async () => {
        const response = await fetch("/api/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(summaryPayload),
          signal,
        });

        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
        };

        if (!response.ok) {
          if (
            body.code === "CONFIG_ERROR" ||
            response.status === 400 ||
            response.status === 401 ||
            response.status === 403 ||
            response.status === 404
          ) {
            throw new Error(
              body.error ||
                `Summary request rejected (HTTP ${response.status}).`
            );
          }

          throw new RetryableRequestError(
            body.error ||
              `Summary request failed (HTTP ${response.status}).`,
            response.status
          );
        }

        const parsedSummary = aiSummaryResponseSchema.safeParse(body);
        if (!parsedSummary.success) {
          throw new Error("Invalid summary response format.");
        }

        return parsedSummary.data;
      },
      {
        maxRetries: 1,
        baseDelayMs: 800,
        signal,
        isRetryable: (error) =>
          error instanceof RetryableRequestError,
      }
    );

    return {
      ...baseResult,
      summary: summaryResult.summary,
      keyFindings: summaryResult.keyFindings,
      rootCauses: summaryResult.rootCauses,
      recommendations:
        summaryResult.recommendations.length > 0
          ? summaryResult.recommendations
          : stats.recommendations,
      businessImprovements: summaryResult.businessImprovements,
      shortTermActions: summaryResult.shortTermActions,
      longTermImprovements: summaryResult.longTermImprovements,
      operationalRecommendations:
        summaryResult.operationalRecommendations,
    };
  } catch (error) {
    if (
      error instanceof DOMException &&
      error.name === "AbortError"
    ) {
      throw error;
    }

    return {
      ...baseResult,
      summaryError:
        error instanceof Error
          ? error.message
          : "Unable to generate AI executive summary.",
    };
  }
}
