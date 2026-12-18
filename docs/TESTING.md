# JourneyGuard AI — Testing & Verification

## 1. Static & Build Checks

```bash
npx tsc --noEmit
npx eslint .
npm run build
```

## 2. Automated Verification Coverage

- **CSV Validation (`src/lib/validation.ts`):** Valid/invalid headers, negative numeric checks, 5 MB file limit, 1,250-row limit.
- **ONNX ML Inference (`src/lib/model-runtime.ts`):** Tested at `8`, `100`, `500`, `1,000`, and `1,250` sessions (`rf-v1.0.0-onnx`); missing ONNX file returns HTTP `503 MODEL_MISSING`.
- **Reliability & Retry (`src/lib/batch.ts`, `src/lib/gemini.ts`):** Verified exponential backoff with jitter on `429` (respecting `Retry-After`) and `503`, and zero retries on `400`/`401`/`403`/`404`.
- **Partial Batch Recovery (`src/services/analysis.service.ts`):** Verified preserving ML predictions and batch 1 while retrying only failed batch 2 via `retryFailedGeminiBatches()`.
- **Reporting & Exports (`src/services/pdf.service.ts`, `export.service.ts`, `comparison.service.ts`):** Tested A4 portrait/landscape PDF generation across `8`, `12`, `100`, `500`, and `1,250` sessions, CSV formula-injection neutralization, JSON schema validity, and financial risk coverage ($E = \sum V_i \times P_i$).
- **Max Assistant (`src/app/api/chat/route.ts`, `src/lib/max-tools.ts`):** Verified tool validation, PII stripping, chart-spec Zod validation, NDJSON streaming, and live function calling (`getModelPerformance`).
- **Model Provisioning (`scripts/provision-model.mjs`):** Verified SHA-256 checksum validation (`MODEL_SHA256`) and safe startup handling.

## 3. Production Startup Verification

```bash
npm ci
npm run build
npm run start:prod
```

Verify `GET /api/health` (`200`), `GET /api/health?refresh=1` (`geminiVerified: true`), and all 9 workspace routes.
