import { NextResponse } from "next/server";
import {
  getCachedGeminiVerification,
  getGeminiConfig,
  verifyGeminiConnection,
} from "@/lib/gemini";
import {
  canProvisionOnnxModel,
  getFeatureSchema,
  isOnnxModelAvailable,
} from "@/lib/model-runtime";
import type { HealthStatus } from "@/types/ai";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";
  const runActiveCheck =
    forceRefresh || searchParams.get("verify") === "1";

  const config = getGeminiConfig();
  const mlOnDisk = isOnnxModelAvailable();
  const mlProvisioningConfigured = canProvisionOnnxModel();
  const mlModelAvailable = mlOnDisk || mlProvisioningConfigured;
  let mlModelVersion: string | undefined;
  try {
    mlModelVersion = getFeatureSchema().modelVersion;
  } catch {
    mlModelVersion = undefined;
  }

  // Only invoke a live Gemini request when explicitly requested (?verify=1 or ?refresh=1)
  // or return the cached verification state so platform health polling consumes 0 tokens.
  const verification = runActiveCheck
    ? await verifyGeminiConnection(forceRefresh)
    : (getCachedGeminiVerification() ?? {
        verified: false,
        checkedAt: new Date().toISOString(),
        cached: false,
        error: config.isConfigured
          ? "Gemini connectivity has not been verified yet in this runtime."
          : "GEMINI_API_KEY or GEMINI_MODEL is not configured.",
      });

  const geminiConfigured = config.isConfigured && verification.verified;

  const message = verification.verified
    ? `Gemini AI verified (${config.model}, batch size ${config.batchSize}).`
    : config.isConfigured
      ? (verification.error ??
        "Gemini configured; click Refresh to verify live generation.")
      : "GEMINI_API_KEY is not configured in server environment.";

  const payload: HealthStatus = {
    status:
      mlModelAvailable && verification.verified ? "ok" : "degraded",
    serverOnline: true,
    apiKeyConfigured: config.apiKeyConfigured,
    modelConfigured: config.modelConfigured,
    geminiVerified: verification.verified,
    geminiConfigured,
    geminiCached: verification.cached,
    mlModelAvailable,
    mlProvisioningConfigured,
    mlModelVersion,
    model: config.model,
    batchSize: config.batchSize,
    message,
    geminiError: verification.verified ? undefined : verification.error,
    lastCheckedAt: verification.checkedAt,
  };

  return NextResponse.json(payload, { status: 200 });
}
