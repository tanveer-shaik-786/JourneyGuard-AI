import type { AnalysisHistoryEntry } from "@/services/history.service";
import { buildRecoveryCandidates } from "@/services/recovery.service";
import { calculateRevenueRiskSummary } from "@/lib/revenue-calculator";
import type {
  ComparisonChartPoint,
  ComparisonMetricRow,
  ReportComparison,
} from "@/types/report";

function calcRate(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Number(((part / total) * 100).toFixed(1));
}

function calcRelativePctChange(
  previous: number,
  current: number
): number | null {
  if (previous === 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function countFrictionPrevalence(
  entry: AnalysisHistoryEntry,
  category?: string
): number {
  const customers = entry.analysis.customers;
  if (!customers.length) return 0;

  let affected = 0;
  for (const customer of customers) {
    const categories = (customer.frictionPoints ?? []).filter(
      (f) => f !== "NO_MAJOR_FRICTION"
    );
    if (category) {
      if (
        categories.includes(category as never) ||
        customer.primaryFriction === category
      ) {
        affected += 1;
      }
    } else if (
      categories.length > 0 ||
      (customer.primaryFriction &&
        customer.primaryFriction !== "NO_MAJOR_FRICTION")
    ) {
      affected += 1;
    }
  }
  return calcRate(affected, customers.length);
}

/**
 * Compares two IndexedDB analysis snapshots with size-normalized rates,
 * absolute differences, percentage-point differences, and compatibility warnings.
 */
export function compareAnalysisSnapshots(
  previous: AnalysisHistoryEntry,
  current: AnalysisHistoryEntry
): ReportComparison {
  const compatibilityWarnings: string[] = [];

  if (previous.id === current.id) {
    compatibilityWarnings.push(
      "The same analysis snapshot is selected for both Previous and Current."
    );
  }

  if (previous.mlModelVersion !== current.mlModelVersion) {
    compatibilityWarnings.push(
      `Model version mismatch: Previous used "${previous.mlModelVersion}" while Current used "${current.mlModelVersion}".`
    );
  }

  if (previous.mlStatus !== current.mlStatus) {
    compatibilityWarnings.push(
      `ML inference status differs (Previous: ${previous.mlStatus}, Current: ${current.mlStatus}).`
    );
  }

  if (previous.isDemonstrationData !== current.isDemonstrationData) {
    compatibilityWarnings.push(
      "One snapshot uses synthetic demonstration data while the other uses an uploaded dataset."
    );
  }

  const prevTotal = previous.analysis.totalCustomers || previous.sessionCount;
  const currTotal = current.analysis.totalCustomers || current.sessionCount;

  const prevUnique =
    previous.analysis.uniqueCustomers ?? previous.uniqueCustomers;
  const currUnique =
    current.analysis.uniqueCustomers ?? current.uniqueCustomers;

  const prevCritical =
    previous.analysis.criticalRiskCustomers ??
    previous.analysis.customers.filter(
      (c) => (c.riskClassification ?? c.riskLevel) === "Critical"
    ).length;
  const currCritical =
    current.analysis.criticalRiskCustomers ??
    current.analysis.customers.filter(
      (c) => (c.riskClassification ?? c.riskLevel) === "Critical"
    ).length;

  const prevHigh = previous.analysis.customers.filter(
    (c) => (c.riskClassification ?? c.riskLevel) === "High"
  ).length;
  const currHigh = current.analysis.customers.filter(
    (c) => (c.riskClassification ?? c.riskLevel) === "High"
  ).length;

  const prevHighRate = calcRate(prevHigh + prevCritical, prevTotal);
  const currHighRate = calcRate(currHigh + currCritical, currTotal);

  const prevCritRate = calcRate(prevCritical, prevTotal);
  const currCritRate = calcRate(currCritical, currTotal);

  const prevFrictionRate = countFrictionPrevalence(previous);
  const currFrictionRate = countFrictionPrevalence(current);

  const prevRecovery = buildRecoveryCandidates(
    previous.analysis.customers
  ).eligibleCandidates;
  const currRecovery = buildRecoveryCandidates(
    current.analysis.customers
  ).eligibleCandidates;

  const prevRecoveryRate = calcRate(prevRecovery.length, prevTotal);
  const currRecoveryRate = calcRate(currRecovery.length, currTotal);

  const prevFinance = calculateRevenueRiskSummary(
    previous.analysis.customers,
    new Set(prevRecovery.map((c) => c.sessionId))
  );
  const currFinance = calculateRevenueRiskSummary(
    current.analysis.customers,
    new Set(currRecovery.map((c) => c.sessionId))
  );

  const metrics: ComparisonMetricRow[] = [
    {
      id: "total_sessions",
      label: "Total analyzed sessions",
      previousValue: prevTotal,
      currentValue: currTotal,
      absoluteDiff: currTotal - prevTotal,
      percentagePointDiff: null,
      relativePercentChange: calcRelativePctChange(prevTotal, currTotal),
      unit: "count",
    },
    {
      id: "unique_customers",
      label: "Unique customers",
      previousValue: prevUnique,
      currentValue: currUnique,
      absoluteDiff: currUnique - prevUnique,
      percentagePointDiff: null,
      relativePercentChange: calcRelativePctChange(prevUnique, currUnique),
      unit: "count",
    },
    {
      id: "average_risk",
      label: "Average risk score",
      previousValue: previous.analysis.averageRisk,
      currentValue: current.analysis.averageRisk,
      absoluteDiff: Number(
        (current.analysis.averageRisk - previous.analysis.averageRisk).toFixed(1)
      ),
      percentagePointDiff: null,
      relativePercentChange: calcRelativePctChange(
        previous.analysis.averageRisk,
        current.analysis.averageRisk
      ),
      unit: "score",
    },
    {
      id: "high_risk_rate",
      label: "High & critical risk rate",
      previousValue: prevHighRate,
      currentValue: currHighRate,
      absoluteDiff: Number((currHighRate - prevHighRate).toFixed(1)),
      percentagePointDiff: Number((currHighRate - prevHighRate).toFixed(1)),
      relativePercentChange: calcRelativePctChange(prevHighRate, currHighRate),
      unit: "percent",
    },
    {
      id: "critical_risk_rate",
      label: "Critical risk rate",
      previousValue: prevCritRate,
      currentValue: currCritRate,
      absoluteDiff: Number((currCritRate - prevCritRate).toFixed(1)),
      percentagePointDiff: Number((currCritRate - prevCritRate).toFixed(1)),
      relativePercentChange: calcRelativePctChange(prevCritRate, currCritRate),
      unit: "percent",
    },
    {
      id: "friction_prevalence",
      label: "Friction prevalence",
      previousValue: prevFrictionRate,
      currentValue: currFrictionRate,
      absoluteDiff: Number((currFrictionRate - prevFrictionRate).toFixed(1)),
      percentagePointDiff: Number(
        (currFrictionRate - prevFrictionRate).toFixed(1)
      ),
      relativePercentChange: calcRelativePctChange(
        prevFrictionRate,
        currFrictionRate
      ),
      unit: "percent",
    },
    {
      id: "recovery_rate",
      label: "Recovery candidate rate",
      previousValue: prevRecoveryRate,
      currentValue: currRecoveryRate,
      absoluteDiff: Number((currRecoveryRate - prevRecoveryRate).toFixed(1)),
      percentagePointDiff: Number(
        (currRecoveryRate - prevRecoveryRate).toFixed(1)
      ),
      relativePercentChange: calcRelativePctChange(
        prevRecoveryRate,
        currRecoveryRate
      ),
      unit: "percent",
    },
    {
      id: "avg_cart_value",
      label: "Average cart value",
      previousValue: prevFinance.averageCartValue,
      currentValue: currFinance.averageCartValue,
      absoluteDiff:
        currFinance.averageCartValue - prevFinance.averageCartValue,
      percentagePointDiff: null,
      relativePercentChange: calcRelativePctChange(
        prevFinance.averageCartValue,
        currFinance.averageCartValue
      ),
      unit: "currency",
    },
    {
      id: "prob_weighted_exposure",
      label: "Probability-weighted cart exposure",
      previousValue: prevFinance.probabilityWeightedExposure,
      currentValue: currFinance.probabilityWeightedExposure,
      absoluteDiff:
        currFinance.probabilityWeightedExposure -
        prevFinance.probabilityWeightedExposure,
      percentagePointDiff: null,
      relativePercentChange: calcRelativePctChange(
        prevFinance.probabilityWeightedExposure,
        currFinance.probabilityWeightedExposure
      ),
      unit: "currency",
    },
  ];

  const chartData: ComparisonChartPoint[] = [
    {
      metric: "High/Critical Risk",
      previous: prevHighRate,
      current: currHighRate,
    },
    {
      metric: "Payment Friction",
      previous: countFrictionPrevalence(previous, "PAYMENT_FAILURE"),
      current: countFrictionPrevalence(current, "PAYMENT_FAILURE"),
    },
    {
      metric: "Delivery Friction",
      previous: countFrictionPrevalence(previous, "HIGH_DELIVERY_CHARGES"),
      current: countFrictionPrevalence(current, "HIGH_DELIVERY_CHARGES"),
    },
    {
      metric: "Checkout Friction",
      previous: countFrictionPrevalence(previous, "CHECKOUT_DIFFICULTY"),
      current: countFrictionPrevalence(current, "CHECKOUT_DIFFICULTY"),
    },
    {
      metric: "Recovery Candidates",
      previous: prevRecoveryRate,
      current: currRecoveryRate,
    },
  ];

  return {
    previousEntry: {
      id: previous.id,
      datasetName: previous.datasetName,
      createdAt: previous.createdAt,
      mlModelVersion: previous.mlModelVersion,
      sessionCount: prevTotal,
      uniqueCustomers: prevUnique,
    },
    currentEntry: {
      id: current.id,
      datasetName: current.datasetName,
      createdAt: current.createdAt,
      mlModelVersion: current.mlModelVersion,
      sessionCount: currTotal,
      uniqueCustomers: currUnique,
    },
    compatibilityWarnings,
    metrics,
    chartData,
    disclaimer:
      "Comparison normalizes rates by session count. Observed differences between datasets do not establish causal business improvement or recovery effectiveness.",
  };
}
