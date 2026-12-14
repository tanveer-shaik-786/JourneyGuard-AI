import type { Customer, RiskLevel } from "@/types/analysis";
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
