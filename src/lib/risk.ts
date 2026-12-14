import type { RiskClassification, RiskLevel } from "@/types/analysis";
import type { DataSufficiency } from "@/types/friction";
import type { CustomerJourneyRecord } from "@/types/dataset";

export function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 30) return "Medium";
  return "Low";
}

export function classifyRisk(
  score: number,
  dataSufficiency: DataSufficiency = "Sufficient"
): RiskClassification {
  if (dataSufficiency === "Insufficient") {
    return "Insufficient Data";
  }
  return classifyRiskLevel(score);
}

export function getRiskClassificationColor(
  classification: RiskClassification
): string {
  switch (classification) {
    case "Critical":
      return "#dc2626";
    case "High":
      return "#ea580c";
    case "Medium":
      return "#d97706";
    case "Low":
      return "#059669";
    case "Insufficient Data":
      return "#64748b";
  }
}

export function assessRecordDataSufficiency(
  record: Pick<
    CustomerJourneyRecord,
    | "session_duration"
    | "products_viewed"
    | "search_count"
    | "cart_value"
    | "cart_items"
    | "payment_failures"
    | "delivery_charge"
    | "checkout_attempts"
    | "product_comparisons"
    | "delivery_page_views"
    | "checkout_duration"
    | "customer_feedback"
  >
): DataSufficiency {
  const signalFields = [
    record.session_duration,
    record.products_viewed,
    record.search_count,
    record.cart_value,
    record.cart_items,
    record.payment_failures,
    record.delivery_charge,
    record.checkout_attempts,
    record.product_comparisons,
    record.delivery_page_views,
    record.checkout_duration,
    record.customer_feedback,
  ];

  const availableCount = signalFields.filter(
    (value) => value !== null && value !== undefined
  ).length;

  if (availableCount <= 2) return "Insufficient";
  if (availableCount <= 6) return "Partial";
  return "Sufficient";
}
