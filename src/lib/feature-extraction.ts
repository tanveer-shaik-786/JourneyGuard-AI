import type { CustomerJourneyRecord } from "@/types/dataset";
import type { MLPredictionInput } from "@/types/prediction";

export const ML_FEATURE_ORDER = [
  "session_duration",
  "products_viewed",
  "search_count",
  "cart_value",
  "cart_items",
  "payment_failures",
  "delivery_charge",
  "checkout_attempts",
  "product_comparisons",
  "delivery_page_views",
  "checkout_duration",
] as const;

export function extractMLFeatures(
  records: CustomerJourneyRecord[]
): MLPredictionInput[] {
  return records.map((record) => ({
    session_id: record.session_id,
    session_duration: record.session_duration,
    products_viewed: record.products_viewed,
    search_count: record.search_count,
    cart_value: record.cart_value,
    cart_items: record.cart_items,
    payment_failures: record.payment_failures,
    delivery_charge: record.delivery_charge,
    checkout_attempts: record.checkout_attempts,
    product_comparisons: record.product_comparisons,
    delivery_page_views: record.delivery_page_views,
    checkout_duration: record.checkout_duration,
  }));
}

export function toFloat32FeatureMatrix(
  inputs: MLPredictionInput[],
  featureOrder: string[]
): Float32Array {
  const cols = featureOrder.length;
  const buffer = new Float32Array(inputs.length * cols);

  inputs.forEach((row, rowIndex) => {
    const recordMap = row as unknown as Record<string, number | null>;
    featureOrder.forEach((featureName, colIndex) => {
      const value = recordMap[featureName];
      buffer[rowIndex * cols + colIndex] =
        value === null || value === undefined || Number.isNaN(value)
          ? Number.NaN
          : Number(value);
    });
  });

  return buffer;
}
