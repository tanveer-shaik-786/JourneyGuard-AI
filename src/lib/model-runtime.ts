import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type * as OrtModule from "onnxruntime-node";
import type { FeatureSchemaMetadata } from "@/types/model";
import type {
  MLPredictionInput,
  MLSessionPrediction,
} from "@/types/prediction";
import { toFloat32FeatureMatrix } from "@/lib/feature-extraction";
import { classifyRiskLevel } from "@/lib/risk";

const MODELS_DIR = path.join(process.cwd(), "models");
const LOCAL_ONNX_PATH = path.join(MODELS_DIR, "abandonment_model.onnx");
const TMP_MODELS_DIR = path.join(os.tmpdir(), "journeyguard-models");
const TMP_ONNX_PATH = path.join(TMP_MODELS_DIR, "abandonment_model.onnx");
const SCHEMA_PATH = path.join(MODELS_DIR, "feature_schema.json");

type Ort = typeof OrtModule;

let cachedSession: OrtModule.InferenceSession | null = null;
let sessionInitPromise: Promise<OrtModule.InferenceSession> | null = null;
let ortPromise: Promise<Ort> | null = null;

// Load the native ONNX runtime lazily so that routes which only read model
// metadata (health, chat, metrics) keep working even if the native library
// cannot be loaded in the current serverless environment.
function loadOrt(): Promise<Ort> {
  if (!ortPromise) {
    ortPromise = import("onnxruntime-node")
      .then((mod) => ((mod as { default?: Ort }).default ?? mod) as Ort)
      .catch((err) => {
        ortPromise = null;
        throw err;
      });
  }
  return ortPromise;
}
let modelProvisionPromise: Promise<string> | null = null;
let cachedSchema: FeatureSchemaMetadata | null = null;

function computeFileSha256(filePath: string): string {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex").toLowerCase();
}

function verifyFileChecksum(filePath: string, expectedSha256: string): boolean {
  if (!expectedSha256) return true;
  return computeFileSha256(filePath) === expectedSha256.trim().toLowerCase();
}

export function resolveExistingOnnxPath(): string | null {
  if (fs.existsSync(LOCAL_ONNX_PATH)) return LOCAL_ONNX_PATH;
  if (fs.existsSync(TMP_ONNX_PATH)) return TMP_ONNX_PATH;
  return null;
}

export function canProvisionOnnxModel(): boolean {
  const downloadUrl = (process.env.MODEL_DOWNLOAD_URL ?? "").trim();
  return downloadUrl.length > 0 && fs.existsSync(SCHEMA_PATH);
}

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
  return Boolean(resolveExistingOnnxPath()) && fs.existsSync(SCHEMA_PATH);
}

/**
 * Ensures the ONNX model artifact is available on disk (local models/ or
 * writable serverless /tmp directory), downloading and verifying SHA-256
 * from MODEL_DOWNLOAD_URL when running on ephemeral serverless filesystems.
 */
export async function ensureOnnxModelPath(): Promise<string> {
  const expectedSha256 = (process.env.MODEL_SHA256 ?? "").trim();
  const existingPath = resolveExistingOnnxPath();

  if (existingPath) {
    if (verifyFileChecksum(existingPath, expectedSha256)) {
      return existingPath;
    }
    if (existingPath === TMP_ONNX_PATH) {
      fs.rmSync(TMP_ONNX_PATH, { force: true });
    } else {
      throw new Error(
        "Local models/abandonment_model.onnx failed MODEL_SHA256 verification."
      );
    }
  }

  const downloadUrl = (process.env.MODEL_DOWNLOAD_URL ?? "").trim();
  if (!downloadUrl) {
    throw new Error(
      "ONNX model file models/abandonment_model.onnx is missing and MODEL_DOWNLOAD_URL is not configured."
    );
  }

  if (!modelProvisionPromise) {
    modelProvisionPromise = (async () => {
      const parsedUrl = new URL(downloadUrl);
      if (
        parsedUrl.protocol !== "https:" &&
        parsedUrl.hostname !== "localhost"
      ) {
        throw new Error("MODEL_DOWNLOAD_URL must use HTTPS in production.");
      }

      fs.mkdirSync(TMP_MODELS_DIR, { recursive: true });
      const tempDownloadPath = path.join(
        TMP_MODELS_DIR,
        `abandonment_model.onnx.${Date.now()}.tmp`
      );

      const headers: Record<string, string> = {};
      const token = (process.env.MODEL_DOWNLOAD_TOKEN ?? "").trim();
      if (token) {
        headers.Authorization = token.startsWith("Bearer ")
          ? token
          : `Bearer ${token}`;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000);

      try {
        const response = await fetch(downloadUrl, {
          method: "GET",
          headers,
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Failed to download ONNX model (HTTP ${response.status}).`
          );
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.byteLength < 1024) {
          throw new Error(
            "Downloaded ONNX artifact is invalid (< 1 KB)."
          );
        }

        fs.writeFileSync(tempDownloadPath, buffer);

        if (
          expectedSha256 &&
          !verifyFileChecksum(tempDownloadPath, expectedSha256)
        ) {
          fs.rmSync(tempDownloadPath, { force: true });
          throw new Error(
            "Downloaded ONNX model failed MODEL_SHA256 integrity verification."
          );
        }

        fs.renameSync(tempDownloadPath, TMP_ONNX_PATH);
        return TMP_ONNX_PATH;
      } finally {
        clearTimeout(timeout);
        if (fs.existsSync(tempDownloadPath)) {
          fs.rmSync(tempDownloadPath, { force: true });
        }
      }
    })().catch((err) => {
      modelProvisionPromise = null;
      throw err;
    });
  }

  return modelProvisionPromise;
}

export async function getInferenceSession(): Promise<{
  session: OrtModule.InferenceSession;
  schema: FeatureSchemaMetadata;
}> {
  const schema = getFeatureSchema();

  if (cachedSession) {
    return { session: cachedSession, schema };
  }

  if (!sessionInitPromise) {
    sessionInitPromise = Promise.all([ensureOnnxModelPath(), loadOrt()])
      .then(([onnxPath, ort]) =>
        ort.InferenceSession.create(onnxPath, {
          executionProviders: ["cpu"],
        })
      )
      .then((session) => {
        cachedSession = session;
        return session;
      })
      .catch((err) => {
        sessionInitPromise = null;
        throw err;
      });
  }

  const session = await sessionInitPromise;
  return { session, schema };
}

export async function runOnnxPredictions(
  inputs: MLPredictionInput[]
): Promise<{
  predictions: MLSessionPrediction[];
  modelVersion: string;
}> {
  const { session, schema } = await getInferenceSession();
  const ort = await loadOrt();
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
