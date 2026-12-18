# JourneyGuard AI — ML Model Documentation

## Model Overview

- **Model Version:** `rf-v1.0.0-onnx`
- **Algorithm:** `RandomForestClassifier` (scikit-learn, exported to ONNX via `skl2onnx`)
- **Preprocessing:** `SimpleImputer(strategy="median")` embedded directly in the ONNX pipeline
- **Inference Runtime:** `onnxruntime-node` (`CPUExecutionProvider`)
- **Input Tensor:** `float_input` (`float32`, shape `[N, 11]`)

## Feature Schema (`models/feature_schema.json`)

Ordered 11 numeric features:
1. `session_duration`
2. `products_viewed`
3. `search_count`
4. `cart_value`
5. `cart_items`
6. `payment_failures`
7. `delivery_charge`
8. `checkout_attempts`
9. `product_comparisons`
10. `delivery_page_views`
11. `checkout_duration`

Excluded from ML inference: `customer_id`, `session_id`, `customer_feedback`, `abandoned`.

## Hyperparameters (`ml/train_model.py`)

- `n_estimators`: `200`
- `max_depth`: `12`
- `min_samples_split`: `10`
- `min_samples_leaf`: `4`
- `random_state`: `42`

## Dataset Split (`models/model_metrics.json`)

- **Strategy:** `GroupShuffleSplit (80/20 by customer_id)`
- **Total Synthetic Sessions:** `5,000` (`2,248` unique customers)
- **Train Split:** `4,048` sessions (`1,798` unique customers, abandonment rate `0.4632`)
- **Held-Out Test Split:** `952` sessions (`450` unique customers, abandonment rate `0.4191`)

## Measured Held-Out Synthetic Test Metrics

| Metric | Value |
| :--- | :--- |
| Accuracy | `0.7311` (`73.11%`) |
| Baseline Accuracy | `0.5809` (`58.09%`) |
| Precision | `0.6819` (`68.19%`) |
| Recall | `0.6717` (`67.17%`) |
| F1 Score | `0.6768` (`67.68%`) |
| ROC-AUC | `0.7741` |

**Confusion Matrix (952 test sessions):**
- True Negative (`TN`): `428`
- False Positive (`FP`): `125`
- False Negative (`FN`): `131`
- True Positive (`TP`): `268`

## Top Feature Importances (`models/feature_importance.json`)

1. `checkout_duration`: `25.84%`
2. `delivery_charge`: `12.19%`
3. `checkout_attempts`: `11.24%`
4. `session_duration`: `10.71%`
5. `cart_value`: `9.13%`

## Known Limitations

- Trained exclusively on synthetic customer journey data (`ml/generate_dataset.py`). Reported metrics do **not** establish real-world production accuracy.
- Risk bands (`Low` 0–29, `Medium` 30–59, `High` 60–79, `Critical` 80–100) are prototype indicators; probabilities are uncalibrated.
