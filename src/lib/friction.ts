import type {
  DetectedFrictionPoint,
  FrictionCategory,
  FrictionSeverity,
} from "@/types/friction";

export const FRICTION_LABELS: Record<FrictionCategory, string> = {
  PAYMENT_FAILURE: "Payment failure",
  HIGH_DELIVERY_CHARGES: "High delivery charges",
  DELIVERY_UNCERTAINTY: "Delivery uncertainty",
  PRODUCT_CONFUSION: "Product confusion",
  CHECKOUT_DIFFICULTY: "Checkout difficulty",
  POOR_RECOMMENDATIONS: "Poor recommendations",
  NAVIGATION_DIFFICULTY: "Navigation difficulty",
  OTHER: "Other friction",
  NO_MAJOR_FRICTION: "No major friction",
};

export const FRICTION_BUSINESS_IMPROVEMENTS: Record<
  FrictionCategory,
  string
> = {
  PAYMENT_FAILURE:
    "Investigate payment gateway failures and expand fallback payment methods.",
  HIGH_DELIVERY_CHARGES:
    "Improve shipping pricing transparency and evaluate threshold-based shipping incentives.",
  DELIVERY_UNCERTAINTY:
    "Improve delivery tracking visibility and show clear estimated delivery dates earlier.",
  PRODUCT_CONFUSION:
    "Improve product descriptions, specifications, and side-by-side comparisons.",
  CHECKOUT_DIFFICULTY:
    "Simplify checkout steps, reduce form friction, and validate inputs inline.",
  POOR_RECOMMENDATIONS:
    "Improve recommendation logic and relevance of related product suggestions.",
  NAVIGATION_DIFFICULTY:
    "Improve search relevance, category filtering, and product discovery flows.",
  OTHER:
    "Review session feedback and behavioral logs for emerging friction patterns.",
  NO_MAJOR_FRICTION:
    "Continue monitoring customer journey performance.",
};

export function formatFrictionLabel(
  category: FrictionCategory | string
): string {
  return FRICTION_LABELS[category as FrictionCategory] ?? category;
}

export function getSuggestedBusinessImprovement(
  category: FrictionCategory
): string {
  return (
    FRICTION_BUSINESS_IMPROVEMENTS[category] ??
    FRICTION_BUSINESS_IMPROVEMENTS.OTHER
  );
}

/**
 * Deduplicates friction categories and enforces that NO_MAJOR_FRICTION
 * never coexists with other detected friction categories.
 */
export function normalizeFrictionCategories(
  primaryFriction: FrictionCategory,
  frictionPoints: FrictionCategory[],
  frictionDetails?: DetectedFrictionPoint[],
  defaultSeverity: FrictionSeverity = "Medium"
): {
  primaryFriction: FrictionCategory;
  frictionPoints: FrictionCategory[];
  frictionDetails: DetectedFrictionPoint[];
} {
  const uniqueCategories = Array.from(
    new Set<FrictionCategory>([primaryFriction, ...frictionPoints])
  );

  const nonNeutral = uniqueCategories.filter(
    (category) => category !== "NO_MAJOR_FRICTION"
  );

  const resolvedPoints: FrictionCategory[] =
    nonNeutral.length > 0 ? nonNeutral : ["NO_MAJOR_FRICTION"];

  const resolvedPrimary: FrictionCategory =
    primaryFriction !== "NO_MAJOR_FRICTION"
      ? primaryFriction
      : resolvedPoints[0];

  const severityMap = new Map<FrictionCategory, FrictionSeverity>();
  for (const detail of frictionDetails ?? []) {
    if (!severityMap.has(detail.category)) {
      severityMap.set(detail.category, detail.severity);
    }
  }

  const resolvedDetails: DetectedFrictionPoint[] = resolvedPoints.map(
    (category) => ({
      category,
      severity:
        category === "NO_MAJOR_FRICTION"
          ? "Low"
          : severityMap.get(category) ?? defaultSeverity,
    })
  );

  return {
    primaryFriction: resolvedPrimary,
    frictionPoints: resolvedPoints,
    frictionDetails: resolvedDetails,
  };
}
