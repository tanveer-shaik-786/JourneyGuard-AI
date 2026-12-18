# JourneyGuard AI

A hybrid Machine Learning (Random Forest + ONNX Runtime) and Generative AI (Google Gemini) customer journey intelligence platform built with Next.js 16, React 19, TypeScript, and CSS Modules.

> **Security & Artifact Policy:** Trained binary model files (`*.onnx`, `*.joblib`), private or generated datasets (`ml/datasets/`), and API credentials (`.env.local`) are intentionally excluded from GitHub. Follow the local setup or Netlify provisioning instructions below.

---

## 1. Key Capabilities

- **Hybrid ML + AI Scoring:** Server-side ONNX Runtime (`onnxruntime-node`) computes authoritative abandonment probabilities across 11 behavioral features, while Google Gemini (`@google/genai`) provides friction classification, root causes, and recovery playbooks.
- **Independent Analytics Workspace:** Dedicated App Router pages for Overview (`/`), Upload & Analyze (`/upload`), Customer Journeys (`/journeys`), Friction Analytics (`/friction`), AI Insights (`/insights`), Recovery Center (`/recovery`), ML Model Performance (`/model`), Analysis History (`/history`), and Business Intelligence Reports (`/reports`).
- **Phase 7 Reporting & BI:** Six customizable report templates, probability-weighted cart value exposure ($E = \sum V_i \times P_i$), IndexedDB dataset comparison, multi-page A4 PDF export (`jspdf` + `jspdf-autotable`), formula-safe CSV export, JSON export, and print styling.
- **Floating Max AI Assistant:** Persistent bottom-right floating assistant (`FloatingMax`) with page awareness, streaming NDJSON responses, Zod-validated read-only tool calling, safe Markdown/table/Recharts rendering, and IndexedDB chat persistence.
- **Phase 7.5 Reliability & Security:** Centralized Gemini retry handler (`429`/`500`/`502`/`503`/`504` with `Retry-After` and jitter), partial batch recovery (`Retry Failed Batches`) without rerunning ML, configurable IP rate limits, PII redaction, singleton ONNX session locking, and cached `/api/health` readiness checks.

---

## 2. Technology Stack

- **Framework:** Next.js `16.5.1` (App Router, Node.js runtime), React `19.3.1`, TypeScript `5`, CSS Modules
- **ML Inference & Training:** `onnxruntime-node` (`^1.31.1`), Python (`scikit-learn`, `skl2onnx`, `onnx`, `joblib`, `pandas`, `numpy`)
- **Generative AI:** `@google/genai` (`^3.9.0`)
- **Visualization & Reporting:** `recharts`, `jspdf`, `jspdf-autotable`, `papaparse`, `zod`, `lucide-react`

---

## 3. Local Setup & Execution

### Prerequisites

- **Node.js** `22.x` or `24.x` (`>=22.0.0 <25.0.0`)
- **Python** `3.10+` (only if regenerating the local ONNX model)
- **Google Gemini API Key**

### Install & Configure

```bash
npm ci
cp .env.example .env.local
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` (the Gemini model name you want to use) in `.env.local`.

### Regenerate ML Artifacts Locally (Optional if `models/abandonment_model.onnx` is absent)

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r ml/requirements.txt
python ml/generate_dataset.py
python ml/train_model.py
python ml/export_model.py
python ml/evaluate_model.py
```

### Run Locally

```bash
npm run dev
# Or production mode with model provisioning check:
npm run build
npm run start:prod
```

---

## 4. Netlify Production Deployment (Phase 8)

JourneyGuard AI deploys on **Netlify** using Netlify's automatic Next.js runtime (configured in [netlify.toml](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/netlify.toml)):

- **Build Command:** `npm run build`
- **Publish Directory:** `.next`
- **Node Version:** `22.14.0`
- **Serverless ONNX Provisioning:** On cold start, [model-runtime.ts](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/src/lib/model-runtime.ts) downloads `abandonment_model.onnx` from `MODEL_DOWNLOAD_URL` into `/tmp`, verifies `MODEL_SHA256`, and caches the ONNX `InferenceSession` without requiring a persistent local filesystem. `next.config.ts` excludes non-Linux binaries (`darwin`, `win32`, `linux/arm64`) so only Linux x64 `onnxruntime-node` binaries are bundled.

See [docs/DEPLOYMENT.md](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/DEPLOYMENT.md) for full Netlify environment variables and serverless timeout/bundle guidance.

---

## 5. Documentation Index

- [Architecture](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/ARCHITECTURE.md)
- [Deployment Guide](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/DEPLOYMENT.md)
- [API Reference](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/API_REFERENCE.md)
- [ML Model & Metrics](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/ML_MODEL.md)
- [Security](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/SECURITY.md)
- [Testing & Verification](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/TESTING.md)
- [Reviewer Demo Guide](file:///c:/Users/tanve/Downloads/Friction%20Detection/journeyguard-ai/docs/DEMO_GUIDE.md)

---

## 6. Synthetic Data & Prototype Limitations

- Model `rf-v1.0.0-onnx` was trained exclusively on synthetic data (`5,000` sessions; held-out synthetic test accuracy `0.7311`, ROC-AUC `0.7741`, baseline `0.5809`). Reported metrics do **not** establish real-world accuracy.
- Risk bands (`Low` 0–29, `Medium` 30–59, `High` 60–79, `Critical` 80–100) and financial exposure estimates are prototype indicators and do not confirm actual revenue loss or realized recovery.
