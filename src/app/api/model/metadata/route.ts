import { NextResponse } from "next/server";
import {
  canProvisionOnnxModel,
  getFeatureSchema,
  isOnnxModelAvailable,
} from "@/lib/model-runtime";
import type { ModelMetadataResponse } from "@/types/model";

export async function GET() {
  try {
    const schema = getFeatureSchema();
    const payload: ModelMetadataResponse = {
      schema,
      onnxAvailable: isOnnxModelAvailable() || canProvisionOnnxModel(),
      runtime: "onnxruntime-node (CPUExecutionProvider)",
      calibrationNotice:
        "Model trained exclusively on synthetic customer journey sessions; probability outputs are uncalibrated prototype indicators.",
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load model metadata.",
      },
      { status: 404 }
    );
  }
}
