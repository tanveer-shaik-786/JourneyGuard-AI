# JourneyGuard AI

A hybrid Machine Learning (Random Forest + ONNX Runtime) and Generative AI (Google Gemini) customer journey intelligence platform built with Next.js, TypeScript, and CSS Modules.

> **Security & Artifact Policy:** Trained binary model files (`*.onnx`, `*.joblib`), private or generated datasets (`ml/datasets/`), and API credentials (`.env.local`) are intentionally excluded from this repository. Follow the instructions below to configure your local environment and regenerate the ML model artifacts locally.

---

## 1. Project Introduction

JourneyGuard AI analyzes e-commerce customer session telemetry and qualitative feedback to detect checkout friction, predict session abandonment risk, and generate actionable recovery strategies. It combines deterministic local ML inference via ONNX Runtime (`onnxruntime-node`) with contextual reasoning from Google Gemini.

## 2. Problem Statement

E-commerce teams often struggle to identify *why* customers abandon carts and *which* sessions warrant immediate intervention. Rule-based thresholds miss multi-factor behavioral signals, while pure LLM pipelines can be costly, non-deterministic, and slow when scoring large session batches.

## 3. Proposed Solution

JourneyGuard AI pairs a supervised **Random Forest Classifier** (exported to ONNX for low-latency server-side inference in Node.js) with **Google Gemini** batch analysis:

- **Quantitative Risk Scoring (ML / ONNX):** Scores each customer session across 11 behavioral features (`session_duration`, `products_viewed`, `search_count`, `cart_value`, `cart_items`, `payment_failures`, `delivery_charge`, `checkout_attempts`, `product_comparisons`, `delivery_page_views`, `checkout_duration`) and classifies sessions into risk bands.
- **Qualitative Friction & Recovery Intelligence (Gemini AI):** Interprets behavioral evidence and customer feedback in batches (`AI_BATCH_SIZE`) to surface friction categories, root-cause summaries, and targeted recovery playbooks.

## 4. Key Functionalities

- **Dataset Ingestion & Validation:** Upload customer journey CSVs or load the reviewed synthetic demonstration dataset (`public/datasets/sample_customer_data.csv`), with schema validation via Zod and CSV parsing via PapaParse.
- **Hybrid ML + AI Analysis:** Server-side ONNX Runtime prediction (`/api/predict`) combined with batched Gemini AI analysis (`/api/analyze`, `/api/summary`).
- **Independent Analytics Pages:** Dedicated workspace views under `src/app/(workspace)/` for overview, journeys, friction breakdown, AI insights, recovery strategies, ML model evaluation (`/model`), reports (`/reports`), upload (`/upload`), and analysis history (`/history`).
- **Model Transparency:** Interactive inspection of model metadata (`/api/model/metadata`), evaluation metrics, ROC/PR curves, confusion matrix, and feature importance (`/api/model/metrics`).
- **Fail-Safe Configuration:** Missing ONNX model artifacts or invalid/missing Gemini API keys return explicit configuration errors (e.g., `503 MODEL_MISSING`) rather than fabricating predictions.

## 5. Technology Stack

- **Frontend & Framework:** Next.js 16 (`16.5.1`), React 19, TypeScript 5, CSS Modules
- **Visualization & UI:** Recharts, Framer Motion, Lucide React
- **Validation & Parsing:** Zod, PapaParse
- **AI Integration:** `@google/genai` (Google Gemini)
- **ML Inference (Node.js):** `onnxruntime-node`
- **ML Training & Export (Python):** `pandas`, `numpy`, `scikit-learn`, `joblib`, `skl2onnx`, `onnx`, `onnxruntime`

## 6. System Architecture

```text
+-------------------------------------------------------------------+
|                     Next.js Workspace UI                          |
|  (Dashboard, Journeys, Friction, Insights, Recovery, Model,       |
|   Reports, History, Upload)                                       |
+---------------------------------+---------------------------------+
                                  |
          +-----------------------+-----------------------+
          |                                               |
          v                                               v
+-------------------------+                   +-----------------------+
|  /api/predict           |                   |  /api/analyze         |
|  /api/model/metadata    |                   |  /api/summary         |
|  /api/model/metrics     |                   |  (@google/genai)      |
|  (onnxruntime-node)     |                   +-----------+-----------+
+------------+------------+                               |
             |                                            v
             v                                  Google Gemini API
+-------------------------+                   (GEMINI_API_KEY)
| models/                 |
|  - abandonment_model    | <--- Generated locally by ml/*.py
|    .onnx (gitignored)   |
|  - feature_schema.json  |
|  - model_metrics.json   |
|  - feature_importance   |
+-------------------------+
```

## 7. Installation Instructions

### Prerequisites

- **Node.js** 20+ and **npm**
- **Python** 3.10+ (for regenerating ML datasets, training, and ONNX export)
- A valid **Google Gemini API key**

### Install Node.js Dependencies

```bash
npm install
```

### Install Python ML Dependencies

```bash
python -m venv .venv
# On Windows PowerShell:
.venv\Scripts\Activate.ps1
# On macOS/Linux:
# source .venv/bin/activate

pip install -r ml/requirements.txt
```

## 8. Environment Variable Setup

Copy `.env.example` to `.env.local` and supply your own local credentials:

```bash
cp .env.example .env.local
```

`.env.local` variables (never commit `.env.local`):

```env
# Google Gemini configuration
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

# AI processing configuration
AI_BATCH_SIZE=20
```

## 9. ML Dataset Generation Instructions

Generate the synthetic 5,000-session labeled dataset (`ml/datasets/customer_journeys_labeled.csv`, gitignored):

```bash
python ml/generate_dataset.py
```

## 10. Model Training Instructions

Train the `SimpleImputer(strategy="median")` + `RandomForestClassifier` pipeline using a group-aware 80/20 split by `customer_id` (persists `ml/artifacts/abandonment_model.joblib`, gitignored):

```bash
python ml/train_model.py
```

## 11. ONNX Export & Evaluation Instructions

Export the trained scikit-learn pipeline to `models/abandonment_model.onnx` (gitignored) and verify numerical parity against Python on 250 held-out test samples:

```bash
python ml/export_model.py
```

Optionally regenerate the evaluation metrics and feature schema JSON files in `models/`:

```bash
python ml/evaluate_model.py
```

## 12. Application Execution Instructions

Start the development server:

```bash
npm run dev
```

Or build and run in production mode:

```bash
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 13. Model Evaluation Methodology

- **Split Strategy:** Group-aware train/test split (`80%` / `20%`) grouped by `customer_id` (`ml/preprocess.py`) to prevent session leakage across the same customer.
- **Preprocessing:** Missing numeric values are imputed using training-set medians (`SimpleImputer(strategy="median")`).
- **Held-Out Synthetic Test Metrics (`rf-v1.0.0-onnx`):**
  - **Accuracy:** `0.7311` (Baseline: `0.5809`)
  - **Precision:** `0.6819`
  - **Recall:** `0.6717`
  - **F1 Score:** `0.6768`
  - **ROC-AUC:** `0.7741`
- **ONNX Parity Verification:** `ml/export_model.py` asserts that maximum probability difference between scikit-learn and ONNX Runtime (`CPUExecutionProvider`) is `<= 1e-4`.

## 14. Synthetic Data Limitations

- The training dataset generated by `ml/generate_dataset.py` is **100% synthetic**, using simulated behavioral archetypes with overlapping distributions and random noise.
- Reported metrics reflect synthetic held-out test performance only and **do not establish real-world accuracy**.
- Risk bands (`Low` 0–29, `Medium` 30–59, `High` 60–79, `Critical` 80–100) are prototype indicators; predicted probabilities are not calibrated for production decisioning without real-world calibration.

## 15. Current Development Status

Phases **1–6.5** are complete:
- Next.js App Router workspace with independent analytics pages and CSS Modules
- CSV upload, validation, and synthetic demonstration dataset support
- Random Forest training pipeline and ONNX Runtime server-side inference
- Google Gemini AI batched friction and recovery analysis
- Model evaluation dashboard, reports view, and analysis history

## 16. Future Scope

- Calibration and retraining on anonymized, consented production telemetry
- Real-time event streaming ingestion and webhook-triggered recovery actions
- Automated drift monitoring and scheduled model re-evaluation
- Multi-tenant authentication and persistent database storage
