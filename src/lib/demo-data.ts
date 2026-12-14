import type {
  Customer,
  AnalysisResult,
  RiskLevel,
} from "@/types/analysis";
import type { CustomerJourneyRecord } from "@/types/dataset";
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
  customers: Customer[],
  options?: {
    isDemoData?: boolean;
    analysisMode?: AnalysisResult["analysisMode"];
  }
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
  const datasetLabel = options?.isDemoData
    ? "synthetic/demonstration dataset"
    : "uploaded dataset";

  const summary = topFriction
    ? `The ${datasetLabel} contains ${totalCustomers} customer records. ${topFriction.name} is the most frequently detected friction, affecting ${topFriction.count} customers. ${highRiskCustomers} customers are classified as high or critical risk. Prioritize recovery actions for these customers.`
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
    analysisMode: options?.analysisMode ?? "synthetic-demo",
  };
}

/**
 * Evaluates raw behavioral DatasetRecords locally as a pre-Phase-4 preview
 * while preserving unknown (null) optional values without coercing them to zero.
 */
export function evaluateBehavioralRecords(
  records: CustomerJourneyRecord[],
  isDemoData: boolean
): AnalysisResult {
  const evaluatedCustomers: Customer[] = records.map((record) => {
    const paymentFailures = record.payment_failures;
    const deliveryCharge = record.delivery_charge;
    const checkoutAttempts = record.checkout_attempts;
    const productComparisons = record.product_comparisons;
    const deliveryPageViews = record.delivery_page_views;
    const checkoutDuration = record.checkout_duration;
    const searchCount = record.search_count;
    const feedback = record.customer_feedback?.toLowerCase() ?? "";

    let score = 12;
    let friction = "No major friction";
    let explanation =
      "Behavioral signals indicate a relatively smooth checkout journey.";
    let recovery = "Continue monitoring the customer journey.";

    if (
      (paymentFailures !== null && paymentFailures >= 2) ||
      feedback.includes("payment")
    ) {
      const failures = paymentFailures ?? 2;
      score = Math.min(98, 72 + failures * 7);
      friction = "Payment failures";
      explanation = `${failures} failed payment attempt(s) detected during checkout.`;
      recovery = "Offer alternative payment methods and instant retry links.";
    } else if (
      (deliveryCharge !== null && deliveryCharge >= 180) ||
      (deliveryPageViews !== null && deliveryPageViews >= 4) ||
      feedback.includes("delivery") ||
      feedback.includes("shipping")
    ) {
      score = Math.min(
        82,
        58 + (deliveryPageViews !== null ? deliveryPageViews * 3 : 8)
      );
      friction = "High delivery charges";
      explanation =
        "Elevated shipping cost or repeated delivery page checks suggest shipping friction.";
      recovery = "Provide eligible shipping incentives or clearer delivery ETAs.";
    } else if (
      (checkoutAttempts !== null && checkoutAttempts >= 3) ||
      (checkoutDuration !== null && checkoutDuration >= 210) ||
      feedback.includes("complicated") ||
      feedback.includes("checkout")
    ) {
      score = Math.min(
        76,
        46 + (checkoutAttempts !== null ? checkoutAttempts * 5 : 10)
      );
      friction = "Complicated checkout";
      explanation =
        "Multiple checkout attempts or extended checkout duration indicate usability friction.";
      recovery = "Simplify checkout steps and offer contextual assistance.";
    } else if (
      (searchCount !== null && searchCount >= 8) ||
      feedback.includes("irrelevant") ||
      feedback.includes("recommendation")
    ) {
      score = 52;
      friction = "Poor recommendations";
      explanation =
        "High search volume and browsing without conversion suggest discovery mismatch.";
      recovery = "Improve personalized product recommendations.";
    } else if (
      (productComparisons !== null && productComparisons >= 5) ||
      feedback.includes("choose") ||
      feedback.includes("unclear")
    ) {
      score = 62;
      friction = "Unclear product details";
      explanation =
        "Repeated product comparisons indicate uncertainty in product selection.";
      recovery = "Provide clearer product specifications and comparison guides.";
    } else if (paymentFailures === 1 || checkoutAttempts === 2) {
      score = 38;
      friction = "Minor checkout hesitation";
      explanation =
        "Mild friction signals observed prior to order completion.";
      recovery = "Send a gentle checkout reminder with support options.";
    }

    return {
      id: record.customer_id,
      sessionId: record.session_id,
      sessionDuration: record.session_duration,
      productsViewed: record.products_viewed,
      searchCount: record.search_count,
      cartValue: record.cart_value,
      cartItems: record.cart_items,
      paymentFailures: record.payment_failures,
      deliveryCharge: record.delivery_charge,
      checkoutAttempts: record.checkout_attempts,
      productComparisons: record.product_comparisons,
      deliveryPageViews: record.delivery_page_views,
      checkoutDuration: record.checkout_duration,
      customerFeedback: record.customer_feedback,
      riskScore: score,
      riskLevel: getRiskLevel(score),
      friction,
      explanation,
      recovery,
    };
  });

  return analyzeCustomers(evaluatedCustomers, {
    isDemoData,
    analysisMode: "behavioral-preview",
  });
}
