import fs from "node:fs";
import path from "node:path";
import * as ort from "onnxruntime-node";
import type { FeatureSchemaMetadata } from "@/types/model";
import type {
  MLPredictionInput,
  MLSessionPrediction,
} from "@/types/prediction";
import { toFloat32FeatureMatrix } from "@/lib/feature-extraction";
import { classifyRiskLevel } from "@/lib/risk";

const MODELS_DIR = path.join(process.cwd(), "models");
const ONNX_PATH = path.join(MODELS_DIR, "abandonment_model.onnx");
const SCHEMA_PATH = path.join(MODELS_DIR, "feature_schema.json");

let cachedSession: ort.InferenceSession | null = null;
let cachedSchema: FeatureSchemaMetadata | null = null;

export function getFeatureSchema(): FeatureSchemaMetadata {
  if (cachedSchema) return cachedSchema;

  if (!fs.existsSync(SCHEMA_PATH)) {
    throw new Error(
      "Feature schema file models/feature_schema.json is missing."
    );
  }

  const raw = fs.readFileSync(SCHEMA_PATH, "utf-8");
  cachedSchema = JSON.parse(raw) as FeatureSchemaMetadata;
  return cachedSchema;
}

export function isOnnxModelAvailable(): boolean {
  return fs.existsSync(ONNX_PATH) && fs.existsSync(SCHEMA_PATH);
}

export async function getInferenceSession(): Promise<{
  session: ort.InferenceSession;
  schema: FeatureSchemaMetadata;
}> {
  const schema = getFeatureSchema();

  if (cachedSession) {
    return { session: cachedSession, schema };
  }

  if (!fs.existsSync(ONNX_PATH)) {
    throw new Error(
      "ONNX model file models/abandonment_model.onnx is missing. Run ml/export_model.py first."
    );
  }

  cachedSession = await ort.InferenceSession.create(ONNX_PATH, {
    executionProviders: ["cpu"],
  });

  return { session: cachedSession, schema };
}

export async function runOnnxPredictions(
  inputs: MLPredictionInput[]
): Promise<{
  predictions: MLSessionPrediction[];
  modelVersion: string;
}> {
  const { session, schema } = await getInferenceSession();
  const featureMatrix = toFloat32FeatureMatrix(
    inputs,
    schema.featureOrder
  );

  const inputTensor = new ort.Tensor("float32", featureMatrix, [
    inputs.length,
    schema.featureOrder.length,
  ]);

  const inputName = session.inputNames[0] ?? schema.inputName;
  const outputs = await session.run({ [inputName]: inputTensor });

  // skl2onnx with zipmap=False outputs label tensor (outputNames[0]) & probability tensor (outputNames[1])
  const labelOutputName = session.outputNames[0];
  const probOutputName = session.outputNames[1];
  const labelData = outputs[labelOutputName]?.data;
  const probData = outputs[probOutputName]?.data as
    | Float32Array
    | undefined;

  if (!probData || probData.length < inputs.length * 2) {
    throw new Error(
      "ONNX model returned unexpected probability tensor shape."
    );
  }

  const predictions: MLSessionPrediction[] = inputs.map(
    (item, index) => {
      const probAbandoned = Number(probData[index * 2 + 1]);
      const clampedProb = Math.max(
        0,
        Math.min(1, Number.isFinite(probAbandoned) ? probAbandoned : 0)
      );
      const riskScore = Math.max(
        0,
        Math.min(100, Math.round(clampedProb * 100))
      );

      const rawLabel = labelData
        ? Number(
            (labelData as BigInt64Array | Int32Array | Float32Array)[
              index
            ]
          )
        : clampedProb >= 0.5
          ? 1
          : 0;

      return {
        sessionId: item.session_id,
        predictedClass: rawLabel === 1 ? 1 : 0,
        abandonmentProbability: Number(clampedProb.toFixed(4)),
        riskScore,
        riskClassification: classifyRiskLevel(riskScore),
        modelVersion: schema.modelVersion,
        predictionStatus: "ok",
      };
    }
  );

  return {
    predictions,
    modelVersion: schema.modelVersion,
  };
}
