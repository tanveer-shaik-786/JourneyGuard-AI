import { NextResponse } from "next/server";
import {
  canProvisionOnnxModel,
  isOnnxModelAvailable,
  runOnnxPredictions,
} from "@/lib/model-runtime";
import { predictRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!isOnnxModelAvailable() && !canProvisionOnnxModel()) {
    return NextResponse.json(
      {
        error:
          "ONNX abandonment model is not available on the server. Provide MODEL_DOWNLOAD_URL (with MODEL_SHA256) in environment variables or run ml/export_model.py locally.",
        code: "MODEL_MISSING",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = predictRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid ML feature payload.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await runOnnxPredictions(parsed.data.records);
    return NextResponse.json(
      {
        predictions: result.predictions,
        modelVersion: result.modelVersion,
        calibrationNotice:
          "Risk bands (Low 0-29, Medium 30-59, High 60-79, Critical 80-100) are prototype indicators; probability estimates are not calibrated.",
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "ONNX Runtime inference failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
