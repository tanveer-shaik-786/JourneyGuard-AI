import type {
  Customer,
  AnalysisResult,
  RiskLevel,
} from "@/types/analysis";

import { getRiskLevel } from "@/lib/utils";

const scenarios = [
  {
    friction: "Payment failures",
    explanation:
      "Repeated payment failures indicate transaction difficulties.",
    recovery: "Offer alternative payment methods.",
    paymentFailures: 3,
    deliveryCharge: 50,
    checkoutAttempts: 4,
    productComparisons: 1,
    minRisk: 80,
    maxRisk: 100,
  },
  {
    friction: "High delivery charges",
    explanation:
      "High shipping charges may discourage purchase completion.",
    recovery: "Provide eligible shipping incentives.",
    paymentFailures: 0,
    deliveryCharge: 350,
    checkoutAttempts: 2,
    productComparisons: 1,
    minRisk: 60,
    maxRisk: 79,
  },
  {
    friction: "Unclear product details",
    explanation:
      "Repeated comparisons suggest uncertainty about product selection.",
    recovery: "Provide clearer product descriptions and comparisons.",
    paymentFailures: 0,
    deliveryCharge: 50,
    checkoutAttempts: 1,
    productComparisons: 8,
    minRisk: 60,
    maxRisk: 79,
  },
  {
    friction: "Complicated checkout",
    explanation:
      "Repeated checkout attempts suggest possible usability issues.",
    recovery: "Simplify checkout and offer contextual assistance.",
    paymentFailures: 0,
    deliveryCharge: 80,
    checkoutAttempts: 4,
    productComparisons: 2,
    minRisk: 30,
    maxRisk: 59,
  },
  {
    friction: "Poor recommendations",
    explanation:
      "The synthetic scenario represents difficulty finding suitable products.",
    recovery: "Improve personalized product recommendations.",
    paymentFailures: 0,
    deliveryCharge: 40,
    checkoutAttempts: 1,
    productComparisons: 5,
    minRisk: 30,
    maxRisk: 59,
  },
  {
    friction: "No major friction",
    explanation:
      "No significant friction is present in this synthetic scenario.",
    recovery: "Continue monitoring the customer journey.",
    paymentFailures: 0,
    deliveryCharge: 0,
    checkoutAttempts: 1,
    productComparisons: 1,
    minRisk: 0,
    maxRisk: 29,
  },
];

export function generateCustomers(
  count: number = 1250,
  seed: number = 42
): Customer[] {
  let state = seed >>> 0;

  function random() {
    state =
      (Math.imul(1664525, state) + 1013904223) >>> 0;

    return state / 4294967296;
  }

  return Array.from({ length: count }, (_, index) => {
    const probability = random();

    const scenario =
      probability < 0.12
        ? scenarios[0]
        : probability < 0.24
          ? scenarios[1]
          : probability < 0.34
            ? scenarios[2]
            : probability < 0.49
              ? scenarios[3]
              : probability < 0.60
                ? scenarios[4]
                : scenarios[5];

    const riskScore =
      scenario.minRisk +
      Math.floor(
        random() *
          (scenario.maxRisk - scenario.minRisk + 1)
      );

    return {
      id: `CUS-${1001 + index}`,
      cartValue: 500 + Math.floor(random() * 9500),
      paymentFailures: scenario.paymentFailures,
      deliveryCharge: scenario.deliveryCharge,
      checkoutAttempts: scenario.checkoutAttempts,
      productComparisons: scenario.productComparisons,
      riskScore,
      riskLevel: getRiskLevel(riskScore),
      friction: scenario.friction,
      explanation: scenario.explanation,
      recovery: scenario.recovery,
    };
  });
}

export function analyzeCustomers(
  customers: Customer[]
): AnalysisResult {
  const totalCustomers = customers.length;

  const averageRisk = totalCustomers
    ? Math.round(
        customers.reduce(
          (total, customer) =>
            total + customer.riskScore,
          0
        ) / totalCustomers
      )
    : 0;

  const highRiskCustomers = customers.filter(
    (customer) => customer.riskScore >= 60
  ).length;

  const recoveryCandidates = customers.filter(
    (customer) => customer.riskScore >= 30
  ).length;

  const levels: RiskLevel[] = [
    "Low",
    "Medium",
    "High",
    "Critical",
  ];

  const colors = [
    "#34d399",
    "#eab308",
    "#fb923c",
    "#fb7185",
  ];

  const riskDistribution = levels.map(
    (name, index) => ({
      name,
      value: customers.filter(
        (customer) => customer.riskLevel === name
      ).length,
      color: colors[index],
    })
  );

  const frictionCounts: Record<string, number> = {};

  customers.forEach((customer) => {
    if (customer.friction !== "No major friction") {
      frictionCounts[customer.friction] =
        (frictionCounts[customer.friction] || 0) + 1;
    }
  });

  const frictionPoints = Object.entries(frictionCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const recommendations = [
    ...new Set(
      customers
        .filter((customer) => customer.riskScore >= 30)
        .map((customer) => customer.recovery)
    ),
  ];

  const topFriction = frictionPoints[0];

  const summary = topFriction
    ? `The synthetic dataset contains ${totalCustomers} customer records. ${topFriction.name} is the most frequently detected friction, affecting ${topFriction.count} customers. ${highRiskCustomers} customers are classified as high or critical risk. Prioritize recovery actions for these customers.`
    : "No significant friction detected in the current dataset.";

  return {
    totalCustomers,
    averageRisk,
    highRiskCustomers,
    recoveryCandidates,
    riskDistribution,
    frictionPoints,
    customers,
    summary,
    recommendations,
  };
}
