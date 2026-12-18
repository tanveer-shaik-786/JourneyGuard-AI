import type { RiskLevel } from "@/types/analysis";

export interface MLPredictionInput {
  session_id: string;
  session_duration: number | null;
  products_viewed: number | null;
  search_count: number | null;
  cart_value: number | null;
  cart_items: number | null;
  payment_failures: number | null;
  delivery_charge: number | null;
  checkout_attempts: number | null;
  product_comparisons: number | null;
  delivery_page_views: number | null;
  checkout_duration: number | null;
}

export interface MLSessionPrediction {
  sessionId: string;
  predictedClass: 0 | 1;
  abandonmentProbability: number;
  riskScore: number;
  riskClassification: RiskLevel;
  modelVersion: string;
  predictionStatus: "ok";
}

export interface PredictBatchResponse {
  predictions: MLSessionPrediction[];
  modelVersion: string;
  calibrationNotice: string;
}
