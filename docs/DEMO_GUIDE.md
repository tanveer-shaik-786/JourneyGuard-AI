# JourneyGuard AI — Reviewer Demonstration Guide

## 1. System Readiness Check

1. Start the application (`npm run start:prod` locally or open your hosted Netlify URL).
2. Inspect the header status indicator (`Gemini Verified`) and verify `/api/health` reports `mlModelAvailable: true` (`rf-v1.0.0-onnx`).

## 2. Dataset Upload & Hybrid ML + AI Analysis (`/upload`)

1. Load the reviewed 8-session sample dataset (`public/datasets/sample_customer_data.csv`) or generate a `100`–`1,250`-session synthetic dataset.
2. Click **Run Analysis**.
3. Highlight the two-stage pipeline:
   - **Stage 1:** ONNX Runtime scores all sessions deterministically (`0–100` risk score).
   - **Stage 2:** Gemini analyzes sanitized batches for friction categories, evidence, and recovery actions (with partial-batch recovery if a batch fails).

## 3. Workspace Walkthrough

- **Overview (`/`):** KPI cards, Risk Distribution donut chart, and Detected Friction Points bar chart.
- **Customer Journeys (`/journeys`):** Searchable, filterable paginated session table with ML abandonment probabilities and behavioral evidence.
- **Friction Analytics (`/friction`):** Overlapping friction category breakdown, severity counts, and associated cart values.
- **Recovery Center (`/recovery`):** Priority-scored candidates (`Urgent`, `High`, `Medium`, `Low`) and local workflow review statuses.
- **ML Model Performance (`/model`):** Real held-out synthetic test metrics (`73.11%` accuracy, `0.7741` ROC-AUC), confusion matrix, ROC/PR curves, and feature importance.
- **Reports (`/reports`):** Six report templates, probability-weighted cart value exposure ($E = \sum V_i \times P_i$), IndexedDB dataset comparison, A4 PDF, CSV, JSON, and print views.

## 4. Floating Max AI Assistant

1. Click the bottom-right **Max** circular launcher button on any page.
2. Test General mode (`"Hello, who are you?"`) and Intelligence mode (`"Summarize my dataset"`, `"What are the major customer friction points?"`, `"Explain my ML model performance"`).
3. Navigate to another page (e.g., `/model` or `/recovery`) and confirm conversation history persists while Max's page awareness updates.
