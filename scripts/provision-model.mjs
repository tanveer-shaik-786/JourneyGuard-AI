import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MODELS_DIR = path.resolve(process.cwd(), "models");
const ONNX_PATH = path.join(MODELS_DIR, "abandonment_model.onnx");
const SCHEMA_PATH = path.join(MODELS_DIR, "feature_schema.json");
const TEMP_PATH = path.join(MODELS_DIR, "abandonment_model.onnx.download");

function computeSha256(filePath) {
  const hash = crypto.createHash("sha256");
  const data = fs.readFileSync(filePath);
  hash.update(data);
  return hash.digest("hex").toLowerCase();
}

function verifyChecksum(filePath, expectedSha256) {
  if (!expectedSha256) return true;
  const actual = computeSha256(filePath);
  return actual === expectedSha256.trim().toLowerCase();
}

export async function provisionModel({ strict = false } = {}) {
  const expectedSha256 = (process.env.MODEL_SHA256 || "").trim();
  const downloadUrl = (process.env.MODEL_DOWNLOAD_URL || "").trim();
  const downloadToken = (process.env.MODEL_DOWNLOAD_TOKEN || "").trim();

  if (!fs.existsSync(SCHEMA_PATH)) {
    const msg =
      "[provision-model] Missing required models/feature_schema.json.";
    if (strict) throw new Error(msg);
    console.warn(msg);
    return { provisioned: false, reason: "SCHEMA_MISSING" };
  }

  fs.mkdirSync(MODELS_DIR, { recursive: true });

  if (fs.existsSync(ONNX_PATH)) {
    if (verifyChecksum(ONNX_PATH, expectedSha256)) {
      const actualHash = computeSha256(ONNX_PATH);
      console.log(
        `[provision-model] ONNX model verified at models/abandonment_model.onnx (SHA-256: ${actualHash.slice(0, 12)}...).`
      );
      return { provisioned: true, source: "local", sha256: actualHash };
    }

    console.warn(
      "[provision-model] Existing models/abandonment_model.onnx failed SHA-256 verification."
    );
    if (!downloadUrl) {
      throw new Error(
        "Local ONNX model checksum mismatch and MODEL_DOWNLOAD_URL is not configured."
      );
    }
  }

  if (!downloadUrl) {
    const msg =
      "[provision-model] WARNING: models/abandonment_model.onnx is missing and MODEL_DOWNLOAD_URL is not set. /api/predict will return 503 MODEL_MISSING.";
    if (strict) {
      throw new Error(msg);
    }
    console.warn(msg);
    return { provisioned: false, reason: "URL_NOT_CONFIGURED" };
  }

  const parsedUrl = new URL(downloadUrl);
  if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
    throw new Error(
      "MODEL_DOWNLOAD_URL must use HTTPS in production."
    );
  }

  console.log(
    `[provision-model] Downloading ONNX model from configured private storage (${parsedUrl.hostname})...`
  );

  const headers = {};
  if (downloadToken) {
    headers.Authorization = downloadToken.startsWith("Bearer ")
      ? downloadToken
      : `Bearer ${downloadToken}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);

  try {
    const response = await fetch(downloadUrl, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(
        `Model download failed with HTTP ${response.status} ${response.statusText}.`
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength < 1024) {
      throw new Error(
        "Downloaded ONNX artifact is unexpectedly small (< 1 KB)."
      );
    }

    fs.writeFileSync(TEMP_PATH, buffer);

    if (expectedSha256 && !verifyChecksum(TEMP_PATH, expectedSha256)) {
      fs.rmSync(TEMP_PATH, { force: true });
      throw new Error(
        "Downloaded ONNX artifact failed MODEL_SHA256 integrity verification."
      );
    }

    fs.renameSync(TEMP_PATH, ONNX_PATH);
    const finalHash = computeSha256(ONNX_PATH);
    console.log(
      `[provision-model] Provisioned models/abandonment_model.onnx (${buffer.byteLength} bytes, SHA-256: ${finalHash.slice(0, 12)}...).`
    );
    return { provisioned: true, source: "download", sha256: finalHash };
  } finally {
    clearTimeout(timeout);
    if (fs.existsSync(TEMP_PATH)) {
      fs.rmSync(TEMP_PATH, { force: true });
    }
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isDirectRun) {
  const strict = process.argv.includes("--strict");
  provisionModel({ strict }).catch((error) => {
    console.error(
      `[provision-model] ERROR: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  });
}
