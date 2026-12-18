# JourneyGuard AI — API Reference

All routes execute in the Next.js **Node.js runtime** (default Next.js 16 App Router server runtime; `onnxruntime-node` is configured via `serverExternalPackages`). Internal clients call relative `/api/*` paths.

## 1. `GET /api/health`

Lightweight service readiness and dependency check.
- **Query params:** `?verify=1` (run live Gemini check if uncached) or `?refresh=1` (force live Gemini check).
- **Default behavior (no params):** Zero billable Gemini API calls; returns cached connectivity state.
- **Response (`200`):**
  ```json
  {
    "status": "ok",
    "serverOnline": true,
    "apiKeyConfigured": true,
    "modelConfigured": true,
    "geminiVerified": true,
    "geminiConfigured": true,
    "geminiCached": true,
    "mlModelAvailable": true,
    "mlModelVersion": "rf-v1.0.0-onnx",
    "model": "gemini-3.5-flash-lite",
    "batchSize": 20,
    "lastCheckedAt": "2026-12-18T12:55:00.000Z"
  }
  ```

## 2. `POST /api/predict`

Runs server-side Random Forest ONNX Runtime inference (`onnxruntime-node`).
- **Body:** `{ "records": MLPredictionInput[] }` (1 to 1,250 records, strict Zod validation).
- **Responses:**
  - `200`: `{ predictions, modelVersion, calibrationNotice }`
  - `400`: Invalid JSON or feature payload
  - `503` (`MODEL_MISSING`): `models/abandonment_model.onnx` or `feature_schema.json` missing

## 3. `GET /api/model/metadata`

Returns `models/feature_schema.json`, `onnxAvailable`, runtime string, and calibration notice (`200` or `404`).

## 4. `GET /api/model/metrics`

Returns persisted `models/model_metrics.json` evaluation metrics/curves and `models/feature_importance.json` (`200` or `404`).

## 5. `POST /api/analyze`

Runs batched Gemini structured JSON friction & recovery analysis.
- **Limits:** Configurable IP rate limit (`RATE_LIMIT_ANALYZE_MAX`, default 60/min), max body `512 KB`, 1–50 sanitized records per batch (`customer_id` removed, PII redacted).
- **Responses:**
  - `200`: `{ results, reconciliation, model }`
  - `400` / `401` / `413` / `429` (`Retry-After`) / `503`

## 6. `POST /api/summary`

Generates executive summary, key findings, root causes, and recommendations from aggregated TypeScript statistics.
- **Limits:** Configurable IP rate limit (`RATE_LIMIT_SUMMARY_MAX`, default 30/min), max body `256 KB`.

## 7. `POST /api/chat`

Streams NDJSON events (`delta`, `tool_status`, `tool_calls`, `done`, `error`) for the floating **Max** AI assistant.
- **Limits:** Configurable IP rate limit (`RATE_LIMIT_CHAT_MAX`, default 24/min), max body `256 KB`, max 24 messages (4,000 chars each), 45s timeout, `AbortSignal` cancellation.
- **Tools:** Validates 9 read-only functions (`getAnalysisSummary`, `getCustomerDetails`, `getCustomerRisk`, `getHighRiskCustomers`, `getFrictionAnalytics`, `getRecoveryRecommendations`, `getModelPerformance`, `getFinancialRisk`, `compareAnalyses`).
