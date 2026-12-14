import type { Customer } from "@/types/analysis";
import type {
  RecoveryPriorityTier,
  RecoveryPriorityWeights,
} from "@/types/recovery";

export const DEFAULT_PRIORITY_WEIGHTS: RecoveryPriorityWeights = {
  riskWeight: 0.6,
  cartWeight: 0.25,
  evidenceWeight: 0.15,
  cartBenchmark: 5000,
};

export function deriveCartBenchmark(customers: Customer[]): number {
  const validCartValues = customers
    .map((customer) => customer.cartValue)
    .filter((value): value is number => value !== null && value > 0)
    .sort((a, b) => a - b);

  if (validCartValues.length === 0) {
    return DEFAULT_PRIORITY_WEIGHTS.cartBenchmark;
  }

  const p75Index = Math.min(
    validCartValues.length - 1,
    Math.floor(validCartValues.length * 0.75)
  );

  return Math.max(1000, Math.round(validCartValues[p75Index]));
}

export function normalizeCartValue(
  cartValue: number | null,
  benchmark: number = DEFAULT_PRIORITY_WEIGHTS.cartBenchmark
): number {
  if (cartValue === null || cartValue <= 0 || benchmark <= 0) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round((cartValue / benchmark) * 100))
  );
}

export function calculateEvidenceStrength(customer: Customer): number {
  const sufficiency = customer.dataSufficiency ?? "Sufficient";
  const baseScore =
    sufficiency === "Sufficient"
      ? 60
      : sufficiency === "Partial"
        ? 40
        : 15;

  const evidenceCount = customer.evidence?.length ?? 0;
  const evidenceBonus = Math.min(25, evidenceCount * 8);

  const signalCount = [
    customer.cartValue,
    customer.paymentFailures,
    customer.deliveryCharge,
    customer.checkoutAttempts,
    customer.productComparisons,
    customer.checkoutDuration,
    customer.customerFeedback,
  ].filter((value) => value !== null && value !== undefined).length;

  const signalBonus = Math.min(15, signalCount * 2);

  return Math.max(
    0,
    Math.min(100, baseScore + evidenceBonus + signalBonus)
  );
}

export function calculatePriorityScore(
  riskScore: number,
  normalizedCart: number,
  evidenceStrength: number,
  weights: RecoveryPriorityWeights = DEFAULT_PRIORITY_WEIGHTS
): number {
  const clampedRisk = Math.max(0, Math.min(100, riskScore));
  const clampedCart = Math.max(0, Math.min(100, normalizedCart));
  const clampedEvidence = Math.max(0, Math.min(100, evidenceStrength));

  const raw =
    weights.riskWeight * clampedRisk +
    weights.cartWeight * clampedCart +
    weights.evidenceWeight * clampedEvidence;

  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function classifyRecoveryPriority(
  priorityScore: number
): RecoveryPriorityTier {
  if (priorityScore >= 80) return "Urgent";
  if (priorityScore >= 60) return "High";
  if (priorityScore >= 30) return "Medium";
  return "Low";
}

export function getRecoveryPriorityColor(
  priority: RecoveryPriorityTier
): string {
  switch (priority) {
    case "Urgent":
      return "#dc2626";
    case "High":
      return "#ea580c";
    case "Medium":
      return "#d97706";
    case "Low":
      return "#059669";
  }
}
