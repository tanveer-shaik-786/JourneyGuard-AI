import type { Customer, RiskLevel } from "@/types/analysis";
import type { FrictionCategory } from "@/types/friction";
import type {
  RecoveryActionStatusType,
  RecoveryCandidate,
  RecoveryPriorityWeights,
  RecoveryRecommendationItem,
} from "@/types/recovery";
import { formatFrictionLabel } from "@/lib/friction";
import {
  calculateEvidenceStrength,
  calculatePriorityScore,
  classifyRecoveryPriority,
  DEFAULT_PRIORITY_WEIGHTS,
  deriveCartBenchmark,
  normalizeCartValue,
} from "@/lib/priority";
import { classifyRisk } from "@/lib/risk";
import { getRiskLevel } from "@/lib/utils";

export interface OrganizedRecoveryStrategy {
  action: string;
  priority: RiskLevel;
  affectedCustomers: number;
  averageRisk: number;
  frictions: string[];
}

const PRIORITY_RANK: Record<RiskLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const FRICTION_STRATEGY_TEMPLATES: Record<
  FrictionCategory,
  {
    action: string;
    channel: string;
    timing: string;
    benefit: string;
    eligibility: string;
  }
> = {
  PAYMENT_FAILURE: {
    action: "Offer alternative payment options and instant retry link",
    channel: "In-session modal / Transactional email",
    timing: "Immediate (within 5–15 minutes of failed attempt)",
    benefit: "Helps unblock transaction completion without re-entering cart items",
    eligibility: "Session has recorded payment failures or payment-related feedback",
  },
  HIGH_DELIVERY_CHARGES: {
    action: "Offer eligible shipping incentives or threshold guidance",
    channel: "On-site cart banner / Follow-up email",
    timing: "Before session exit or within 1 hour",
    benefit: "Addresses shipping cost sensitivity when margin rules permit",
    eligibility: "Elevated delivery charge or repeated delivery cost checks observed",
  },
  DELIVERY_UNCERTAINTY: {
    action: "Provide estimated delivery dates and tracking clarity",
    channel: "Product & checkout inline notice / Support chat",
    timing: "In-session or within 30 minutes",
    benefit: "Reduces fulfillment hesitation with transparent arrival windows",
    eligibility: "Repeated delivery page views or delivery clarity feedback",
  },
  PRODUCT_CONFUSION: {
    action: "Provide product comparisons and specification highlights",
    channel: "Guided comparison widget / Advisory email",
    timing: "Within 2 hours of high comparison activity",
    benefit: "Helps resolve uncertainty between competing product variants",
    eligibility: "Multiple product comparisons or unclear specification feedback",
  },
  CHECKOUT_DIFFICULTY: {
    action: "Offer streamlined checkout assistance and cart preservation",
    channel: "Contextual support prompt / Recovery email",
    timing: "Immediate upon repeated checkout attempts",
    benefit: "Reduces multi-step form friction and prevents cart loss",
    eligibility: "Multiple checkout attempts or extended checkout duration",
  },
  POOR_RECOMMENDATIONS: {
    action: "Suggest relevant product alternatives based on viewed items",
    channel: "Personalized browse follow-up",
    timing: "Within 4–12 hours",
    benefit: "Improves product-market fit for customers struggling to find items",
    eligibility: "High search count or irrelevant recommendation feedback",
  },
  NAVIGATION_DIFFICULTY: {
    action: "Provide guided product discovery and category shortcuts",
    channel: "On-site discovery assistant / Follow-up email",
    timing: "Within 2–4 hours",
    benefit: "Shortens path to relevant catalog items",
    eligibility: "Elevated search/browsing friction signals",
  },
  OTHER: {
    action: "Review session feedback and provide contextual support",
    channel: "Customer support outreach",
    timing: "Within 24 hours",
    benefit: "Addresses session-specific issues not covered by standard rules",
    eligibility: "Evidence-supported friction observed outside standard categories",
  },
  NO_MAJOR_FRICTION: {
    action: "No intervention required — continue monitoring",
    channel: "None",
    timing: "Not applicable",
    benefit: "Avoids unnecessary messaging to low-friction journeys",
    eligibility: "Not eligible for active intervention",
  },
};

export function getRecoveryPriority(score: number): RiskLevel {
  return getRiskLevel(score);
}

export function organizeRecoveryStrategies(
  customers: Customer[]
): OrganizedRecoveryStrategy[] {
  const grouped = new Map<
    string,
    {
      priority: RiskLevel;
      count: number;
      riskSum: number;
      frictions: Set<string>;
    }
  >();

  for (const customer of customers) {
    if (customer.riskScore < 30) continue;

    const priority =
      customer.recoveryPriority ??
      getRecoveryPriority(customer.riskScore);
    const actions =
      customer.recoverySuggestions &&
      customer.recoverySuggestions.length > 0
        ? customer.recoverySuggestions
        : [customer.recovery];

    for (const rawAction of actions) {
      const action = rawAction.trim();
      if (!action) continue;

      const existing = grouped.get(action);
      if (!existing) {
        grouped.set(action, {
          priority,
          count: 1,
          riskSum: customer.riskScore,
          frictions: new Set([customer.friction]),
        });
      } else {
        existing.count += 1;
        existing.riskSum += customer.riskScore;
        existing.frictions.add(customer.friction);
        if (PRIORITY_RANK[priority] > PRIORITY_RANK[existing.priority]) {
          existing.priority = priority;
        }
      }
    }
  }

  return Array.from(grouped.entries())
    .map(([action, entry]) => ({
      action,
      priority: entry.priority,
      affectedCustomers: entry.count,
      averageRisk: Math.round(entry.riskSum / entry.count),
      frictions: Array.from(entry.frictions).slice(0, 3),
    }))
    .sort((a, b) => {
      const priorityDiff =
        PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.affectedCustomers - a.affectedCustomers;
    });
}

export function assessRecoveryEligibility(customer: Customer): {
  eligible: boolean;
  reason?: string;
} {
  const primary = customer.primaryFriction ?? "OTHER";
  const nonNeutralFrictions = (customer.frictionPoints ?? [primary]).filter(
    (category) => category !== "NO_MAJOR_FRICTION"
  );

  if (nonNeutralFrictions.length === 0) {
    return {
      eligible: false,
      reason: "No major friction detected in session.",
    };
  }

  const hasConcreteEvidence = (customer.evidence?.length ?? 0) > 0;
  if (
    customer.dataSufficiency === "Insufficient" &&
    !hasConcreteEvidence
  ) {
    return {
      eligible: false,
      reason:
        "Insufficient behavioral data and no supporting friction evidence.",
    };
  }

  if (customer.riskScore < 20 && !hasConcreteEvidence) {
    return {
      eligible: false,
      reason: "Low risk score without actionable intervention evidence.",
    };
  }

  return { eligible: true };
}

function buildRecommendationsForCustomer(
  customer: Customer,
  sessionId: string
): RecoveryRecommendationItem[] {
  const categories = (
    customer.frictionPoints && customer.frictionPoints.length > 0
      ? customer.frictionPoints
      : [customer.primaryFriction ?? "OTHER"]
  ).filter((category) => category !== "NO_MAJOR_FRICTION");

  const aiSuggestions = customer.recoverySuggestions ?? [];
  const evidence = customer.evidence ?? [];

  return categories.map((category, index) => {
    const template =
      FRICTION_STRATEGY_TEMPLATES[category] ??
      FRICTION_STRATEGY_TEMPLATES.OTHER;
    const label = formatFrictionLabel(category);
    const recommendedAction =
      aiSuggestions[index] ?? template.action;

    return {
      id: `${sessionId}-${category}-${index}`,
      sessionId,
      customerId: customer.id,
      frictionCategory: category,
      frictionLabel: label,
      recommendedAction,
      reason:
        customer.rootCause ||
        `${label} detected with an estimated risk score of ${customer.riskScore}/100.`,
      suggestedChannel: template.channel,
      suggestedTiming: template.timing,
      expectedBenefit: template.benefit,
      eligibilityConditions: template.eligibility,
      supportingEvidence: evidence,
    };
  });
}

export function buildRecoveryCandidates(
  customers: Customer[],
  actionStatusMap: Record<string, RecoveryActionStatusType> = {},
  customWeights?: Partial<RecoveryPriorityWeights>
): {
  eligibleCandidates: RecoveryCandidate[];
  excludedCount: number;
  cartBenchmark: number;
} {
  const cartBenchmark =
    customWeights?.cartBenchmark ?? deriveCartBenchmark(customers);

  const weights: RecoveryPriorityWeights = {
    riskWeight:
      customWeights?.riskWeight ?? DEFAULT_PRIORITY_WEIGHTS.riskWeight,
    cartWeight:
      customWeights?.cartWeight ?? DEFAULT_PRIORITY_WEIGHTS.cartWeight,
    evidenceWeight:
      customWeights?.evidenceWeight ??
      DEFAULT_PRIORITY_WEIGHTS.evidenceWeight,
    cartBenchmark,
  };

  const eligibleCandidates: RecoveryCandidate[] = [];
  let excludedCount = 0;

  for (const customer of customers) {
    const eligibility = assessRecoveryEligibility(customer);
    if (!eligibility.eligible) {
      excludedCount += 1;
      continue;
    }

    const sessionId = customer.sessionId ?? customer.id;
    const primaryFriction: FrictionCategory =
      customer.primaryFriction ?? "OTHER";
    const frictionPoints = (
      customer.frictionPoints && customer.frictionPoints.length > 0
        ? customer.frictionPoints
        : [primaryFriction]
    ).filter((category) => category !== "NO_MAJOR_FRICTION");

    const normalizedCart = normalizeCartValue(
      customer.cartValue,
      cartBenchmark
    );
    const evidenceStrength = calculateEvidenceStrength(customer);
    const priorityScore = calculatePriorityScore(
      customer.riskScore,
      normalizedCart,
      evidenceStrength,
      weights
    );
    const recoveryPriority = classifyRecoveryPriority(priorityScore);
    const recommendations = buildRecommendationsForCustomer(
      customer,
      sessionId
    );
    const riskClassification =
      customer.riskClassification ??
      classifyRisk(customer.riskScore, customer.dataSufficiency);

    eligibleCandidates.push({
      sessionId,
      customerId: customer.id,
      riskScore: customer.riskScore,
      riskClassification,
      cartValue: customer.cartValue,
      primaryFriction,
      primaryFrictionLabel: formatFrictionLabel(primaryFriction),
      frictionPoints,
      evidenceStrength,
      normalizedCartValue: normalizedCart,
      priorityScore,
      recoveryPriority,
      isEligible: true,
      explanation: customer.explanation,
      primaryAction:
        recommendations[0]?.recommendedAction ?? customer.recovery,
      recommendations,
      actionStatus: actionStatusMap[sessionId] ?? "Suggested",
    });
  }

  eligibleCandidates.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    eligibleCandidates,
    excludedCount,
    cartBenchmark,
  };
}
