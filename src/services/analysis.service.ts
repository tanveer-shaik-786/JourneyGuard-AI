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
  parseRetryAfterHeader,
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

const BATCH_CONCURRENCY = 2;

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
    primaryFriction: undefined,
    frictionPoints: [],
    frictionDetails: [],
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

async function processGeminiBatches(
  targetRecords: CustomerJourneyRecord[],
  mlBySession: Map<string, MLSessionPrediction>,
  aiBySession: Map<string, AISessionAnalysis>,
  totalRecords: number,
  options: AnalyzeDatasetOptions
): Promise<{
  failedBatches: number;
  totalBatches: number;
  missingSessions: string[];
  duplicateSessions: string[];
  unexpectedSessions: string[];
  geminiFatalError?: string;
}> {
  const { batchSize = 20, signal, onProgress, onStatusChange } = options;

  const batches = createBatches(targetRecords, batchSize);
  const totalBatches = batches.length;

  const missingSet = new Set<string>();
  const duplicateSessions: string[] = [];
  const unexpectedSessions: string[] = [];
  let completedBatches = 0;
  let failedBatches = 0;
  let geminiFatalError: string | undefined;
  let abortRemaining = false;

  onStatusChange?.("analyzing");
  onProgress?.({
    totalRecords,
    processedRecords: aiBySession.size,
    completedBatches: 0,
    totalBatches,
    failedBatches: 0,
    currentBatch: totalBatches > 0 ? 1 : 0,
    percentage: totalBatches === 0 ? 100 : 0,
    missingSessions: [],
    duplicateSessions: [],
    unexpectedSessions: [],
  });

  if (totalBatches === 0) {
    return {
      failedBatches: 0,
      totalBatches: 0,
      missingSessions: [],
      duplicateSessions: [],
      unexpectedSessions: [],
    };
  }

  let nextBatchIdx = 0;

  async function worker() {
    while (true) {
      if (signal?.aborted) {
        throw new DOMException("Analysis cancelled", "AbortError");
      }
      if (abortRemaining) {
        return;
      }

      const batchIndex = nextBatchIdx;
      nextBatchIdx += 1;
      if (batchIndex >= batches.length) {
        return;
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
                response.status === 404 ||
                response.status === 413
              ) {
                throw new Error(
                  body.error ||
                    `Request rejected (HTTP ${response.status}).`
                );
              }

              const retryAfterMs = parseRetryAfterHeader(
                response.headers.get("retry-after")
              );
              throw new RetryableRequestError(
                body.error ||
                  `Batch ${batchIndex + 1} failed (HTTP ${response.status}).`,
                response.status,
                retryAfterMs
              );
            }

            return body as AnalyzeBatchResponse;
          },
          {
            maxRetries: 3,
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

        for (const id of reconciliation.missingSessions) missingSet.add(id);
        duplicateSessions.push(...reconciliation.duplicateSessions);
        unexpectedSessions.push(...reconciliation.unexpectedSessions);

        for (const aiItem of reconciliation.matched) {
          if (!aiBySession.has(aiItem.sessionId)) {
            aiBySession.set(aiItem.sessionId, aiItem);
          }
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
        for (const id of expectedIds) missingSet.add(id);

        if (!(error instanceof RetryableRequestError)) {
          abortRemaining = true;
        }
      } finally {
        completedBatches += 1;
        onProgress?.({
          totalRecords,
          processedRecords: Math.min(totalRecords, aiBySession.size),
          completedBatches,
          totalBatches,
          failedBatches,
          currentBatch: Math.min(completedBatches + 1, totalBatches),
          percentage: Math.round((completedBatches / totalBatches) * 100),
          missingSessions: Array.from(missingSet),
          duplicateSessions: [...duplicateSessions],
          unexpectedSessions: [...unexpectedSessions],
        });
      }
    }
  }

  const workerCount = Math.min(BATCH_CONCURRENCY, totalBatches);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  // Include any remaining records if a fatal config error stopped early
  for (const record of targetRecords) {
    if (!aiBySession.has(record.session_id) && mlBySession.has(record.session_id)) {
      missingSet.add(record.session_id);
    }
  }

  return {
    failedBatches,
    totalBatches,
    missingSessions: Array.from(missingSet),
    duplicateSessions,
    unexpectedSessions,
    geminiFatalError,
  };
}

async function finalizeHybridResult(
  records: CustomerJourneyRecord[],
  mlBySession: Map<string, MLSessionPrediction>,
  mlModelVersion: string,
  aiBySession: Map<string, AISessionAnalysis>,
  batchOutcome: {
    failedBatches: number;
    totalBatches: number;
    missingSessions: string[];
    geminiFatalError?: string;
  },
  options: AnalyzeDatasetOptions,
  existingSummary?: AISummaryResponse
): Promise<AnalysisResult> {
  const { isDemoData = false, signal, onStatusChange } = options;
  const totalRecords = records.length;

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

  const failedSessionIds = records
    .filter((r) => !aiBySession.has(r.session_id))
    .map((r) => r.session_id);

  const geminiStatus: AnalysisResult["geminiStatus"] =
    aiBySession.size === 0
      ? "unavailable"
      : failedSessionIds.length > 0 || batchOutcome.failedBatches > 0
        ? "partial"
        : "completed";

  const stats = calculateStatistics(combinedCustomers, {
    expectedRecords: totalRecords,
    missingSessions: failedSessionIds,
    isDemoData,
    analysisMode: "hybrid-ml-ai",
  });

  const baseResult: AnalysisResult = {
    ...stats,
    mlModelVersion,
    mlStatus: "completed",
    geminiStatus,
    geminiError:
      geminiStatus === "completed" ? undefined : batchOutcome.geminiFatalError,
    failedSessionIds,
    failedBatchesCount: batchOutcome.failedBatches,
    totalBatchesCount: batchOutcome.totalBatches,
  };

  if (geminiStatus === "unavailable") {
    return {
      ...baseResult,
      summaryError:
        batchOutcome.geminiFatalError ||
        "Gemini AI service was unavailable. ML abandonment risk predictions are preserved.",
    };
  }

  if (existingSummary && geminiStatus === "partial") {
    return {
      ...baseResult,
      ...existingSummary,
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
    processedRecords: aiBySession.size,
    expectedRecords: totalRecords,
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

          const retryAfterMs = parseRetryAfterHeader(
            response.headers.get("retry-after")
          );
          throw new RetryableRequestError(
            body.error ||
              `Summary request failed (HTTP ${response.status}).`,
            response.status,
            retryAfterMs
          );
        }

        const parsedSummary = aiSummaryResponseSchema.safeParse(body);
        if (!parsedSummary.success) {
          throw new Error("Invalid summary response format.");
        }

        return parsedSummary.data;
      },
      {
        maxRetries: 2,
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

export async function analyzeDataset(
  records: CustomerJourneyRecord[],
  options: AnalyzeDatasetOptions = {}
): Promise<AnalysisResult> {
  const { signal, onStatusChange } = options;

  onStatusChange?.("predicting");
  const mlResponse = await predictWithML(records, signal);
  const mlBySession = new Map<string, MLSessionPrediction>(
    mlResponse.predictions.map((pred) => [pred.sessionId, pred])
  );

  const aiBySession = new Map<string, AISessionAnalysis>();
  const batchOutcome = await processGeminiBatches(
    records,
    mlBySession,
    aiBySession,
    records.length,
    options
  );

  return finalizeHybridResult(
    records,
    mlBySession,
    mlResponse.modelVersion,
    aiBySession,
    batchOutcome,
    options
  );
}

/**
 * Recovers only failed or missing Gemini batches while preserving existing
 * ONNX ML predictions and previously completed session analyses.
 */
export async function retryFailedGeminiBatches(
  records: CustomerJourneyRecord[],
  existingResult: AnalysisResult,
  options: AnalyzeDatasetOptions = {}
): Promise<AnalysisResult> {
  const mlBySession = new Map<string, MLSessionPrediction>();
  const aiBySession = new Map<string, AISessionAnalysis>();
  const modelVersion = existingResult.mlModelVersion ?? "rf-v1.0.0-onnx";

  for (const customer of existingResult.customers) {
    const sessionId = customer.sessionId ?? customer.id;
    mlBySession.set(sessionId, {
      sessionId,
      predictedClass: customer.mlPredictedClass ?? (customer.riskScore >= 50 ? 1 : 0),
      abandonmentProbability:
        customer.mlProbability ?? Number((customer.riskScore / 100).toFixed(4)),
      riskScore: customer.riskScore,
      riskClassification: customer.riskLevel,
      modelVersion: customer.mlModelVersion ?? modelVersion,
      predictionStatus: "ok",
    });

    if (
      customer.primaryFriction &&
      customer.friction !== "AI explanation unavailable"
    ) {
      aiBySession.set(sessionId, {
        sessionId,
        riskScore: customer.riskScore,
        riskClassification:
          customer.riskClassification ?? customer.riskLevel,
        primaryFriction: customer.primaryFriction,
        frictionPoints: customer.frictionPoints ?? [customer.primaryFriction],
        frictionDetails: customer.frictionDetails ?? [],
        evidence: customer.evidence ?? [],
        rootCause: customer.rootCause ?? "",
        explanation: customer.explanation,
        dataSufficiency: customer.dataSufficiency ?? "Sufficient",
        recoverySuggestions: customer.recoverySuggestions ?? [customer.recovery],
        recoveryPriority: customer.recoveryPriority ?? customer.riskLevel,
      });
    }
  }

  // Ensure every record has an ML prediction (in case records were missing one)
  const recordsMissingML = records.filter(
    (r) => !mlBySession.has(r.session_id)
  );
  if (recordsMissingML.length > 0) {
    const mlExtra = await predictWithML(recordsMissingML, options.signal);
    for (const pred of mlExtra.predictions) {
      mlBySession.set(pred.sessionId, pred);
    }
  }

  const failedRecords = records.filter(
    (r) => !aiBySession.has(r.session_id)
  );

  const batchOutcome = await processGeminiBatches(
    failedRecords,
    mlBySession,
    aiBySession,
    records.length,
    options
  );

  return finalizeHybridResult(
    records,
    mlBySession,
    modelVersion,
    aiBySession,
    batchOutcome,
    options
  );
}
