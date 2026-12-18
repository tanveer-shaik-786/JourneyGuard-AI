# JourneyGuard AI — Netlify Deployment Guide

JourneyGuard AI deploys on **Netlify** using Netlify's automatic Next.js runtime (`@netlify/plugin-nextjs`), running App Router pages and API routes as Node.js serverless functions (`publish = ".next"`).

## 1. Prerequisites

- GitHub repository synced cleanly (`https://github.com/tanveer-shaik-786/JourneyGuard-AI.git`, `main` branch).
- Google AI Studio API key (`GEMINI_API_KEY`).
- Private HTTPS object storage URL hosting `abandonment_model.onnx` (`3,968,412` bytes, SHA-256: `1fccbd9f4f706797e121fcbac076ac9fd27bf8453c05757df39449683ed8678e`).

## 2. Serverless ONNX Provisioning (`/tmp`)

Trained binary artifacts (`*.onnx`) are excluded from GitHub and from serverless function bundles (`outputFileTracingExcludes`). On Netlify Functions (AWS Lambda), the deployment directory (`/var/task`) is read-only and ephemeral.

[model-runtime.ts](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/src/lib/model-runtime.ts) handles provisioning automatically without a persistent local filesystem:

1. Checks local `models/abandonment_model.onnx` (dev) or `/tmp/journeyguard-models/abandonment_model.onnx` (warm serverless invocation).
2. On cold start when missing, downloads the ONNX model over HTTPS from `MODEL_DOWNLOAD_URL` (with optional `Authorization: Bearer <MODEL_DOWNLOAD_TOKEN>`), verifies `MODEL_SHA256`, writes atomically to `/tmp`, and caches the ONNX `InferenceSession` in memory.
3. Only Linux x64 `onnxruntime-node` binaries (`~45.85 MB` unzipped) and `models/*.json` metadata are traced into Netlify Functions (`outputFileTracingExcludes` strips macOS, Windows, and Linux ARM64 binaries to stay well under AWS Lambda's 250 MB unzipped limit).

## 3. Netlify Configuration (`netlify.toml`)

```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "22.14.0"

[functions]
  node_bundler = "nft"
  external_node_modules = ["onnxruntime-node"]
  included_files = [
    "models/feature_schema.json",
    "models/feature_importance.json",
    "models/model_metrics.json"
  ]
```

## 4. Netlify Site Settings & Environment Variables

In **Netlify Dashboard → Site configuration**:
- **Repository:** `tanveer-shaik-786/JourneyGuard-AI` (`main` branch)
- **Base directory:** `journeyguard-ai` (if `package.json` is inside `journeyguard-ai/`, or leave blank if repo root)
- **Build command:** `npm run build`
- **Publish directory:** `.next`

Configure environment variables in **Netlify Dashboard → Environment variables** (Scopes: Functions / Builds, never committed to Git):

| Variable | Value | Secret |
| :--- | :--- | :--- |
| `NODE_VERSION` | `22.14.0` | No |
| `APP_ENV` | `production` | No |
| `GEMINI_MODEL` | Your chosen Gemini model name | No |
| `AI_BATCH_SIZE` | `10` (recommended for Netlify 10s free-tier function timeout; `20` on longer timeouts) | No |
| `HEALTH_CHECK_CACHE_TTL_MS` | `300000` | No |
| `GEMINI_API_KEY` | Your Google AI Studio API key | **Yes** |
| `MODEL_DOWNLOAD_URL` | Private HTTPS URL to `abandonment_model.onnx` | **Yes** |
| `MODEL_DOWNLOAD_TOKEN` | Bearer token for private storage (optional) | **Yes** |
| `MODEL_SHA256` | `1fccbd9f4f706797e121fcbac076ac9fd27bf8453c05757df39449683ed8678e` | No |

## 5. Serverless Constraints & Known Limitations

- **Function Timeout (10s on Netlify Free/Starter):** Synchronous serverless functions on Netlify Free plans time out after 10 seconds. If a Gemini batch (`POST /api/analyze`) or `/api/summary` exceeds 10s, reduce `AI_BATCH_SIZE` to `10` and use the UI's **Retry Failed Batches** button for partial recovery.
- **Cold-Start Model Download:** The first `/api/predict` request on a cold instance downloads `abandonment_model.onnx` (`3.97 MB`) to `/tmp`; ensure `MODEL_DOWNLOAD_URL` responds in `< 3s` so inference finishes comfortably within the function timeout.
- **In-Memory State:** Rate-limit buckets (`src/lib/rate-limit.ts`) and `/api/health` Gemini verification cache are per-warm-instance in memory and do not share state across concurrent serverless containers.
