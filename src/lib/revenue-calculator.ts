import type { Customer } from "@/types/analysis";
import type { RevenueRiskSummary } from "@/types/report";

const FINANCIAL_DISCLAIMER =
  "Model-based estimate of cart value exposure (sum of cart value x ML abandonment probability). Does not represent confirmed revenue loss or realized recovery.";

/**
 * Validates that a numeric value is finite and non-negative.
 */
function isValidNonNegativeNumber(
  value: number | null | undefined
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

/**
 * Validates that an ML probability is finite and within [0, 1].
 */
function isValidProbability(
  value: number | null | undefined
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

/**
 * Computes financial risk exposure metrics from validated customer records.
 * Missing probabilities are tracked explicitly in coverage counts rather than
 * silently treated as zero risk.
 */
export function calculateRevenueRiskSummary(
  customers: Customer[],
  recoverySessionIds?: Set<string>
): RevenueRiskSummary {
  if (!customers.length) {
    return {
      totalCartValue: 0,
      averageCartValue: 0,
      highRiskCartValue: 0,
      criticalRiskCartValue: 0,
      highAndCriticalCartValue: 0,
      probabilityWeightedExposure: 0,
      recoveryCandidatesCartValue: 0,
      exposureShareOfTotalPct: 0,
      totalSessions: 0,
      validCartValueCount: 0,
      missingCartValueCount: 0,
      predictedSessionCount: 0,
      missingPredictionCount: 0,
      predictionCoveragePct: 0,
      disclaimer: FINANCIAL_DISCLAIMER,
    };
  }

  let totalCartValue = 0;
  let validCartValueCount = 0;
  let missingCartValueCount = 0;
  let highRiskCartValue = 0;
  let criticalRiskCartValue = 0;
  let probabilityWeightedExposure = 0;
  let recoveryCandidatesCartValue = 0;
  let predictedSessionCount = 0;
  let missingPredictionCount = 0;

  for (const customer of customers) {
    const hasCart = isValidNonNegativeNumber(customer.cartValue);
    const hasProb = isValidProbability(customer.mlProbability);

    if (hasProb) {
      predictedSessionCount += 1;
    } else {
      missingPredictionCount += 1;
    }

    if (!hasCart) {
      missingCartValueCount += 1;
      continue;
    }

    const cartValue = customer.cartValue as number;
    validCartValueCount += 1;
    totalCartValue += cartValue;

    const classification =
      customer.riskClassification ?? customer.riskLevel;

    if (classification === "High") {
      highRiskCartValue += cartValue;
    } else if (classification === "Critical") {
      criticalRiskCartValue += cartValue;
    }

    if (hasProb) {
      probabilityWeightedExposure +=
        cartValue * (customer.mlProbability as number);
    }

    const sessionId = customer.sessionId ?? customer.id;
    const isRecoveryCandidate = recoverySessionIds
      ? recoverySessionIds.has(sessionId)
      : (classification === "High" || classification === "Critical");

    if (isRecoveryCandidate) {
      recoveryCandidatesCartValue += cartValue;
    }
  }

  const averageCartValue =
    validCartValueCount > 0
      ? Math.round(totalCartValue / validCartValueCount)
      : 0;

  const highAndCriticalCartValue = Math.round(
    highRiskCartValue + criticalRiskCartValue
  );
  const roundedTotal = Math.round(totalCartValue);
  const roundedExposure = Math.round(probabilityWeightedExposure);

  const exposureShareOfTotalPct =
    roundedTotal > 0
      ? Number(((roundedExposure / roundedTotal) * 100).toFixed(1))
      : 0;

  const predictionCoveragePct = Number(
    ((predictedSessionCount / customers.length) * 100).toFixed(1)
  );

  return {
    totalCartValue: roundedTotal,
    averageCartValue,
    highRiskCartValue: Math.round(highRiskCartValue),
    criticalRiskCartValue: Math.round(criticalRiskCartValue),
    highAndCriticalCartValue,
    probabilityWeightedExposure: roundedExposure,
    recoveryCandidatesCartValue: Math.round(
      recoveryCandidatesCartValue
    ),
    exposureShareOfTotalPct,
    totalSessions: customers.length,
    validCartValueCount,
    missingCartValueCount,
    predictedSessionCount,
    missingPredictionCount,
    predictionCoveragePct,
    disclaimer: FINANCIAL_DISCLAIMER,
  };
}
