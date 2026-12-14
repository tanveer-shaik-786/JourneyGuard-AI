import type { RiskClassification } from "@/types/analysis";
import type { FrictionCategory } from "@/types/friction";

export const RECOVERY_PRIORITY_TIERS = [
  "Urgent",
  "High",
  "Medium",
  "Low",
] as const;

export type RecoveryPriorityTier =
  (typeof RECOVERY_PRIORITY_TIERS)[number];

export const RECOVERY_ACTION_STATUSES = [
  "Suggested",
  "Under review",
  "Approved for action",
  "Dismissed",
] as const;

export type RecoveryActionStatusType =
  (typeof RECOVERY_ACTION_STATUSES)[number];

export interface RecoveryPriorityWeights {
  riskWeight: number;
  cartWeight: number;
  evidenceWeight: number;
  cartBenchmark: number;
}

export interface RecoveryRecommendationItem {
  id: string;
  sessionId: string;
  customerId: string;
  frictionCategory: FrictionCategory;
  frictionLabel: string;
  recommendedAction: string;
  reason: string;
  suggestedChannel: string;
  suggestedTiming: string;
  expectedBenefit: string;
  eligibilityConditions: string;
  supportingEvidence: string[];
}

export interface RecoveryCandidate {
  sessionId: string;
  customerId: string;
  riskScore: number;
  riskClassification: RiskClassification;
  cartValue: number | null;
  primaryFriction: FrictionCategory;
  primaryFrictionLabel: string;
  frictionPoints: FrictionCategory[];
  evidenceStrength: number;
  normalizedCartValue: number;
  priorityScore: number;
  recoveryPriority: RecoveryPriorityTier;
  isEligible: boolean;
  ineligibilityReason?: string;
  explanation: string;
  primaryAction: string;
  recommendations: RecoveryRecommendationItem[];
  actionStatus: RecoveryActionStatusType;
}

export interface RecoveryStatistics {
  totalCandidates: number;
  urgentInterventions: number;
  associatedCartValue: number;
  cartBenchmarkUsed: number;
  priorityDistribution: Array<{
    priority: RecoveryPriorityTier;
    count: number;
    color: string;
  }>;
  strategyByFriction: Array<{
    category: FrictionCategory;
    label: string;
    count: number;
    urgentCount: number;
  }>;
  candidatesByRiskLevel: Array<{
    riskLevel: RiskClassification;
    count: number;
  }>;
  cartValueByPriority: Array<{
    priority: RecoveryPriorityTier;
    cartValue: number;
  }>;
}
