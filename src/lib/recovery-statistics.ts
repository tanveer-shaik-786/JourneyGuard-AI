import type { RiskClassification } from "@/types/analysis";
import type { FrictionCategory } from "@/types/friction";
import {
  RECOVERY_PRIORITY_TIERS,
  type RecoveryCandidate,
  type RecoveryPriorityTier,
  type RecoveryStatistics,
} from "@/types/recovery";
import { formatFrictionLabel } from "@/lib/friction";
import { getRecoveryPriorityColor } from "@/lib/priority";

export function calculateRecoveryStatistics(
  candidates: RecoveryCandidate[],
  cartBenchmarkUsed: number
): RecoveryStatistics {
  const totalCandidates = candidates.length;
  const urgentInterventions = candidates.filter(
    (candidate) => candidate.recoveryPriority === "Urgent"
  ).length;

  // Sum cart values once per eligible candidate to prevent double-counting
  const associatedCartValue = candidates.reduce(
    (sum, candidate) =>
      sum + (candidate.cartValue !== null ? candidate.cartValue : 0),
    0
  );

  const priorityDistribution = RECOVERY_PRIORITY_TIERS.map(
    (priority: RecoveryPriorityTier) => ({
      priority,
      count: candidates.filter(
        (candidate) => candidate.recoveryPriority === priority
      ).length,
      color: getRecoveryPriorityColor(priority),
    })
  );

  const frictionBuckets = new Map<
    FrictionCategory,
    { count: number; urgentCount: number }
  >();

  for (const candidate of candidates) {
    const uniqueFrictions = new Set(
      candidate.frictionPoints.length > 0
        ? candidate.frictionPoints
        : [candidate.primaryFriction]
    );

    for (const category of uniqueFrictions) {
      if (category === "NO_MAJOR_FRICTION") continue;
      const current = frictionBuckets.get(category) ?? {
        count: 0,
        urgentCount: 0,
      };
      current.count += 1;
      if (candidate.recoveryPriority === "Urgent") {
        current.urgentCount += 1;
      }
      frictionBuckets.set(category, current);
    }
  }

  const strategyByFriction = Array.from(frictionBuckets.entries())
    .map(([category, stats]) => ({
      category,
      label: formatFrictionLabel(category),
      count: stats.count,
      urgentCount: stats.urgentCount,
    }))
    .sort((a, b) => b.count - a.count);

  const riskTiers: RiskClassification[] = [
    "Critical",
    "High",
    "Medium",
    "Low",
    "Insufficient Data",
  ];

  const candidatesByRiskLevel = riskTiers
    .map((riskLevel) => ({
      riskLevel,
      count: candidates.filter(
        (candidate) => candidate.riskClassification === riskLevel
      ).length,
    }))
    .filter((item) => item.count > 0);

  const cartValueByPriority = RECOVERY_PRIORITY_TIERS.map(
    (priority) => ({
      priority,
      cartValue: candidates
        .filter((candidate) => candidate.recoveryPriority === priority)
        .reduce(
          (sum, candidate) =>
            sum +
            (candidate.cartValue !== null ? candidate.cartValue : 0),
          0
        ),
    })
  );

  return {
    totalCandidates,
    urgentInterventions,
    associatedCartValue,
    cartBenchmarkUsed,
    priorityDistribution,
    strategyByFriction,
    candidatesByRiskLevel,
    cartValueByPriority,
  };
}
