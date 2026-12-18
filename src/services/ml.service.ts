import type { CustomerJourneyRecord } from "@/types/dataset";
import type {
  ModelMetadataResponse,
  ModelMetricsResponse,
} from "@/types/model";
import type { PredictBatchResponse } from "@/types/prediction";
import { extractMLFeatures } from "@/lib/feature-extraction";

export async function predictWithML(
  records: CustomerJourneyRecord[],
  signal?: AbortSignal
): Promise<PredictBatchResponse> {
  const features = extractMLFeatures(records);

  const response = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ records: features }),
    signal,
  });

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & Partial<PredictBatchResponse>;

  if (!response.ok || !body.predictions) {
    throw new Error(
      body.error ||
        `ML prediction request failed (HTTP ${response.status}).`
    );
  }

  return body as PredictBatchResponse;
}

export async function fetchModelMetrics(): Promise<ModelMetricsResponse> {
  const response = await fetch("/api/model/metrics");
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & Partial<ModelMetricsResponse>;

  if (!response.ok || !body.evaluation) {
    throw new Error(
      body.error ||
        `Failed to load model metrics (HTTP ${response.status}).`
    );
  }

  return body as ModelMetricsResponse;
}

export async function fetchModelMetadata(): Promise<ModelMetadataResponse> {
  const response = await fetch("/api/model/metadata");
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & Partial<ModelMetadataResponse>;

  if (!response.ok || !body.schema) {
    throw new Error(
      body.error ||
        `Failed to load model metadata (HTTP ${response.status}).`
    );
  }

  return body as ModelMetadataResponse;
}
