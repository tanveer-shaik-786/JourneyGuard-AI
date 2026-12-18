# JourneyGuard AI — Security Architecture

## Credential & Artifact Isolation

- **Server-Only Secrets:** `GEMINI_API_KEY`, `MODEL_DOWNLOAD_URL`, and `MODEL_DOWNLOAD_TOKEN` exist strictly in server environment variables (`.env.local` locally, Render Dashboard env vars in production). They are never imported in client components or returned in API payloads.
- **Git Exclusions (`.gitignore`):** `.env*` (except `.env.example`), `*.onnx`, `*.joblib`, `ml/artifacts/`, `ml/datasets/`, private keys, and local databases are excluded from Git.
- **No Public Model Exposure:** `abandonment_model.onnx` resides in `models/` (never `public/`) and is verified against `MODEL_SHA256` during provisioning (`scripts/provision-model.mjs`).

## API & Input Security

- **Strict Zod Validation:** Every route (`/api/predict`, `/api/analyze`, `/api/summary`, `/api/chat`) validates payloads with strict Zod schemas.
- **Rate Limiting & Payload Caps (`src/lib/rate-limit.ts`):** Configurable sliding-window IP rate limits (`429` + `Retry-After`) and request body byte caps (`413`, `256–512 KB`).
- **PII Redaction:** `sanitizeRecordsForAI()` strips `customer_id` and redacts emails/phones in `customer_feedback`. Max's client tool layer (`src/lib/context-builder.ts`) excludes `customerFeedback` entirely.
- **Prompt Injection Defense:** System prompts (`src/lib/prompts.ts`, `src/lib/max-prompts.ts`) instruct Gemini to treat dataset fields strictly as untrusted data. Max's 9 tools are read-only and Zod-validated against an explicit allowlist.
- **Safe Rendering & Exports:** `ChatMessage.tsx` renders Markdown with React elements (no `dangerouslySetInnerHTML`, no raw HTML/JS execution) and strips raw hex codes/invalid `chart-spec` payloads. CSV exports use `sanitizeFormulaValue()` to neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Error Sanitization:** `parseGeminiApiError()` redacts API keys (`AIza...`, `gen-...`, Bearer tokens) and suppresses stack traces.
