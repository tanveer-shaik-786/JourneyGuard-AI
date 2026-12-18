# JourneyGuard AI — System Architecture

## Overview

JourneyGuard AI is a full-stack Next.js App Router application combining deterministic server-side Machine Learning inference (`onnxruntime-node`) with Generative AI reasoning (`@google/genai`).

## Architectural Layers

```text
+----------------------------------------------------------------------+
|                        Browser Client (React 19)                     |
|  Pages: /, /upload, /journeys, /friction, /insights, /recovery,      |
|         /model, /history, /reports                                   |
|  Floating Assistant: FloatingMax (bottom-right launcher & popup)     |
|  Client Storage: IndexedDB (analysis snapshots & Max chat history)   |
+----------------------------------+-----------------------------------+
                                   | Relative HTTPS calls (/api/*)
                                   v
+----------------------------------------------------------------------+
|               Next.js Server Runtime (Netlify Functions / Node 22)     |
|  - /api/health          (Readiness, ONNX status, cached Gemini check)|
|  - /api/predict         (ONNX Runtime Random Forest inference)       |
|  - /api/model/metadata  (Feature schema & ONNX runtime status)       |
|  - /api/model/metrics   (Persisted evaluation JSON & curves)         |
|  - /api/analyze         (Batched Gemini friction/recovery JSON)      |
|  - /api/summary         (Aggregated Gemini executive summary)        |
|  - /api/chat            (Max streaming NDJSON + read-only tools)     |
+------------------+-----------------------------------+---------------+
                   |                                   |
                   v                                   v
+----------------------------------+    +------------------------------+
| Provisioned Serverless ML Cache    |    |   Google Gemini API          |
|  /tmp/journeyguard-models/        |    |   (executeGeminiRequest:     |
|    abandonment_model.onnx          |    |    timeout, jitter backoff,  |
|  models/*.json (traced via nft)    |    |    Retry-After, rate limit)  |
+----------------------------------+
```

## Hybrid ML + AI Data Flow

1. **Ingestion & Validation (`src/lib/validation.ts`):** Uploaded CSVs or synthetic datasets (`100–1,250` sessions) are parsed via PapaParse and validated with Zod.
2. **Authoritative ML Scoring (`POST /api/predict`):** Quantitative behavioral features (`11` numeric inputs) are scored by `onnxruntime-node` using a singleton `InferenceSession` (`src/lib/model-runtime.ts`). Risk score (`0–100`) and abandonment probability belong exclusively to the Random Forest model.
3. **Contextual AI Enrichment (`POST /api/analyze`):** Sessions are stripped of `customer_id`, emails/phones are redacted, and batches (`AI_BATCH_SIZE`, bounded concurrency `2`) are sent to Gemini for friction classification, evidence extraction, and recovery suggestions.
4. **Partial Recovery (`src/services/analysis.service.ts`):** Failed batches preserve ML predictions and completed AI batches, exposing `retryFailedGeminiBatches()` to re-run only missing sessions.
5. **Executive Synthesis & Reporting (`POST /api/summary`, `src/services/report.service.ts`, `pdf.service.ts`):** TypeScript computes deterministic aggregates and financial exposure ($E = \sum V_i \times P_i$), while Gemini generates executive narratives and `jsPDF` produces synchronized A4 PDFs.
6. **Floating Max Assistant (`POST /api/chat`, `src/components/max/FloatingMax.tsx`):** Persistent bottom-right assistant aware of the active page and dataset without sending full CSVs; retrieves targeted slices via Zod-validated read-only tools.
