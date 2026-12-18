import type {
  AnalysisResult,
  Customer,
  DataSufficiencyDistributionItem,
  FrictionPoint,
  RiskClassification,
  RiskDistribution,
  RiskSegmentationItem,
} from "@/types/analysis";
import type {
  DataSufficiency,
  FrictionBreakdownItem,
  FrictionCategory,
} from "@/types/friction";
import {
  formatFrictionLabel,
  getSuggestedBusinessImprovement,
} from "@/lib/friction";
import {
  classifyRisk,
  getRiskClassificationColor,
} from "@/lib/risk";

export { formatFrictionLabel } from "@/lib/friction";

export function getRiskDistribution(
  customers: Customer[]
): RiskDistribution[] {
  const tiers: RiskClassification[] = [
    "Low",
    "Medium",
    "High",
    "Critical",
    "Insufficient Data",
  ];

  const items = tiers
    .map((name) => ({
      name,
      value: customers.filter(
        (customer) =>
          (customer.riskClassification ??
            classifyRisk(customer.riskScore, customer.dataSufficiency)) ===
          name
      ).length,
      color: getRiskClassificationColor(name),
    }))
    .filter(
      (item) => item.name !== "Insufficient Data" || item.value > 0
    );

  return items;
}

export function getFrictionCounts(
  customers: Customer[]
): FrictionPoint[] {
  const counts: Record<string, number> = {};

  for (const customer of customers) {
    const categories =
      customer.frictionPoints && customer.frictionPoints.length > 0
        ? customer.frictionPoints
        : customer.primaryFriction
          ? [customer.primaryFriction]
          : customer.friction &&
              customer.friction !== "AI explanation unavailable"
            ? [customer.friction]
            : [];

    const seenForSession = new Set<string>();
    for (const rawCategory of categories) {
      const label = formatFrictionLabel(rawCategory);
      if (
        label === "No major friction" ||
        seenForSession.has(label)
      ) {
        continue;
      }
      seenForSession.add(label);
      counts[label] = (counts[label] || 0) + 1;
    }
  }

  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function getFrictionBreakdown(
  customers: Customer[]
): FrictionBreakdownItem[] {
  const totalSessions = customers.length;
  if (!totalSessions) return [];

  const buckets = new Map<
    FrictionCategory,
    {
      sessions: number;
      riskSum: number;
      highRiskSessions: number;
    }
  >();

  for (const customer of customers) {
    const categories =
      customer.frictionPoints && customer.frictionPoints.length > 0
        ? customer.frictionPoints
        : customer.primaryFriction
          ? [customer.primaryFriction]
          : [];

    const uniqueForSession = new Set(categories);
    for (const category of uniqueForSession) {
      if (category === "NO_MAJOR_FRICTION") continue;

      const existing = buckets.get(category) ?? {
        sessions: 0,
        riskSum: 0,
        highRiskSessions: 0,
      };
      existing.sessions += 1;
      existing.riskSum += customer.riskScore;
      if (customer.riskScore >= 60) {
        existing.highRiskSessions += 1;
      }
      buckets.set(category, existing);
    }
  }

  return Array.from(buckets.entries())
    .map(([category, stats]) => ({
      category,
      label: formatFrictionLabel(category),
      affectedSessions: stats.sessions,
      percentageOfSessions: Math.round(
        (stats.sessions / totalSessions) * 100
      ),
      averageRiskScore: Math.round(stats.riskSum / stats.sessions),
      highRiskSessions: stats.highRiskSessions,
      suggestedImprovement: getSuggestedBusinessImprovement(category),
    }))
    .sort((a, b) => b.affectedSessions - a.affectedSessions);
}

export function getRiskSegmentation(
  customers: Customer[]
): RiskSegmentationItem[] {
  const total = customers.length;
  const tiers: RiskClassification[] = [
    "Critical",
    "High",
    "Medium",
    "Low",
    "Insufficient Data",
  ];

  return tiers.map((classification) => {
    const matched = customers.filter(
      (customer) =>
        (customer.riskClassification ??
          classifyRisk(customer.riskScore, customer.dataSufficiency)) ===
        classification
    );

    const associatedCartValue = matched.reduce(
      (sum, customer) =>
        sum + (customer.cartValue !== null ? customer.cartValue : 0),
      0
    );

    return {
      classification,
      sessions: matched.length,
      percentage: total
        ? Math.round((matched.length / total) * 100)
        : 0,
      associatedCartValue,
    };
  });
}

export function getDataSufficiencyDistribution(
  customers: Customer[]
): DataSufficiencyDistributionItem[] {
  const total = customers.length;
  const levels: DataSufficiency[] = [
    "Sufficient",
    "Partial",
    "Insufficient",
  ];

  return levels.map((level) => {
    const count = customers.filter(
      (customer) =>
        (customer.dataSufficiency ?? "Sufficient") === level
    ).length;

    return {
      level,
      sessions: count,
      percentage: total ? Math.round((count / total) * 100) : 0,
    };
  });
}

export function calculateStatistics(
  customers: Customer[],
  options?: {
    expectedRecords?: number;
    missingSessions?: string[];
    isDemoData?: boolean;
    analysisMode?: AnalysisResult["analysisMode"];
  }
): AnalysisResult {
  const totalCustomers = customers.length;
  const uniqueCustomers = new Set(
    customers.map((customer) => customer.id)
  ).size;

  const assessableCustomers = customers.filter(
    (customer) =>
      (customer.riskClassification ??
        classifyRisk(customer.riskScore, customer.dataSufficiency)) !==
      "Insufficient Data"
  );

  const averageRisk = assessableCustomers.length
    ? Math.round(
        assessableCustomers.reduce(
          (sum, customer) => sum + customer.riskScore,
          0
        ) / assessableCustomers.length
      )
    : 0;

  const highRiskCustomers = assessableCustomers.filter(
    (customer) => customer.riskScore >= 60
  ).length;

  const criticalRiskCustomers = assessableCustomers.filter(
    (customer) => customer.riskScore >= 80
  ).length;

  const recoveryCandidates = assessableCustomers.filter(
    (customer) => customer.riskScore >= 30
  ).length;

  const insufficientDataSessions =
    totalCustomers - assessableCustomers.length;

  const multipleFrictionSessions = customers.filter((customer) => {
    const nonNeutral = (customer.frictionPoints ?? []).filter(
      (category) => category !== "NO_MAJOR_FRICTION"
    );
    return nonNeutral.length > 1;
  }).length;

  // Sum cart values once per high-risk session to avoid double-counting overlapping frictions
  const highRiskCartValue = assessableCustomers
    .filter((customer) => customer.riskScore >= 60)
    .reduce(
      (sum, customer) =>
        sum + (customer.cartValue !== null ? customer.cartValue : 0),
      0
    );

  const riskDistribution = getRiskDistribution(customers);
  const frictionPoints = getFrictionCounts(customers);
  const frictionBreakdown = getFrictionBreakdown(customers);
  const riskSegmentation = getRiskSegmentation(customers);
  const dataSufficiencyDistribution =
    getDataSufficiencyDistribution(customers);

  const recommendations = [
    ...new Set(
      assessableCustomers
        .filter((customer) => customer.riskScore >= 30)
        .flatMap((customer) =>
          customer.recoverySuggestions &&
          customer.recoverySuggestions.length > 0
            ? customer.recoverySuggestions
            : [customer.recovery]
        )
    ),
  ].slice(0, 8);

  const expectedRecords = options?.expectedRecords ?? totalCustomers;
  const missingSessions = options?.missingSessions ?? [];
  const isIncomplete =
    totalCustomers < expectedRecords || missingSessions.length > 0;

  const topFriction = frictionPoints[0];
  const datasetLabel = options?.isDemoData
    ? "demonstration dataset"
    : "uploaded dataset";

  const summary = topFriction
    ? `Analyzed ${totalCustomers} of ${expectedRecords} session(s) across ${uniqueCustomers} unique customer(s) in the ${datasetLabel}. ${topFriction.name} is the most frequent friction signal (${topFriction.count} session(s)), and ${highRiskCustomers} session(s) are classified as High or Critical risk.`
    : `Analyzed ${totalCustomers} of ${expectedRecords} session(s) across ${uniqueCustomers} unique customer(s) in the ${datasetLabel} with no major friction patterns detected.`;

  return {
    totalCustomers,
    uniqueCustomers,
    averageRisk,
    highRiskCustomers,
    criticalRiskCustomers,
    recoveryCandidates,
    insufficientDataSessions,
    multipleFrictionSessions,
    highRiskCartValue,
    riskDistribution,
    frictionPoints,
    frictionBreakdown,
    riskSegmentation,
    dataSufficiencyDistribution,
    customers,
    summary,
    recommendations,
    isIncomplete,
    processedRecords: totalCustomers,
    expectedRecords,
    missingSessions,
    analysisMode: options?.analysisMode ?? "ai",
  };
}
