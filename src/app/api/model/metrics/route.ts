import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type {
  FeatureImportanceItem,
  ModelMetricsData,
  ModelMetricsResponse,
} from "@/types/model";

const MODELS_DIR = path.join(process.cwd(), "models");

export async function GET() {
  const metricsPath = path.join(MODELS_DIR, "model_metrics.json");
  const importancePath = path.join(
    MODELS_DIR,
    "feature_importance.json"
  );

  if (!fs.existsSync(metricsPath) || !fs.existsSync(importancePath)) {
    return NextResponse.json(
      {
        error:
          "Model evaluation artifacts not found. Run ml/evaluate_model.py first.",
      },
      { status: 404 }
    );
  }

  try {
    const evaluation = JSON.parse(
      fs.readFileSync(metricsPath, "utf-8")
    ) as ModelMetricsData;
    const importanceDoc = JSON.parse(
      fs.readFileSync(importancePath, "utf-8")
    ) as { features: FeatureImportanceItem[] };

    const payload: ModelMetricsResponse = {
      evaluation,
      featureImportance: importanceDoc.features ?? [],
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to read model evaluation metrics.",
      },
      { status: 500 }
    );
  }
}
