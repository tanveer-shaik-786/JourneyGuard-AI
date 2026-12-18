"""
Evaluates the trained RandomForest pipeline on the held-out group-aware test
split and exports evaluation metrics, curves, feature importance, and schema
to models/*.json.
"""

import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from preprocess import (
    EXCLUDED_COLUMNS,
    FEATURE_COLUMNS,
    GROUP_COLUMN,
    TARGET_COLUMN,
    group_aware_split,
)

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = Path(__file__).parent / "datasets" / "customer_journeys_labeled.csv"
ARTIFACT_PATH = Path(__file__).parent / "artifacts" / "abandonment_model.joblib"
MODELS_DIR = BASE_DIR / "models"

MODEL_VERSION = "rf-v1.0.0-onnx"


def downsample_curve(x_vals: np.ndarray, y_vals: np.ndarray, max_points: int = 45):
    if len(x_vals) <= max_points:
        indices = np.arange(len(x_vals))
    else:
        indices = np.linspace(0, len(x_vals) - 1, max_points, dtype=int)
    return [
        {"x": round(float(x_vals[i]), 4), "y": round(float(y_vals[i]), 4)}
        for i in indices
    ]


def evaluate() -> None:
    bundle = joblib.load(ARTIFACT_PATH)
    pipeline = bundle["pipeline"]
    hyperparameters = bundle["hyperparameters"]

    df = pd.read_csv(DATASET_PATH)
    train_df, test_df = group_aware_split(df, test_size=0.20, random_state=42)

    X_test = test_df[FEATURE_COLUMNS].astype("float32")
    y_test = test_df[TARGET_COLUMN].astype(int)
    y_train = train_df[TARGET_COLUMN].astype(int)

    y_pred = pipeline.predict(X_test)
    y_prob = pipeline.predict_proba(X_test)[:, 1]

    majority_class = int(y_train.mode().iloc[0])
    baseline_accuracy = float(accuracy_score(y_test, np.full_like(y_test, majority_class)))

    cm = confusion_matrix(y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    fpr, tpr, _ = roc_curve(y_test, y_prob)
    pr_precision, pr_recall, _ = precision_recall_curve(y_test, y_prob)

    rf_model = pipeline.named_steps["classifier"]
    importances = rf_model.feature_importances_
    feature_importance_list = sorted(
        [
            {
                "feature": col,
                "importance": round(float(imp), 6),
                "percentage": round(float(imp) * 100.0, 2),
            }
            for col, imp in zip(FEATURE_COLUMNS, importances)
        ],
        key=lambda item: item["importance"],
        reverse=True,
    )

    metrics_payload = {
        "modelVersion": MODEL_VERSION,
        "algorithm": "RandomForestClassifier",
        "preprocessing": ["SimpleImputer(strategy=median)"],
        "evaluatedAt": datetime.now(timezone.utc).isoformat(),
        "syntheticNotice": (
            "This model was trained exclusively on synthetic customer journey data. "
            "Reported metrics reflect synthetic held-out test performance only and do not establish real-world accuracy."
        ),
        "metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "baselineAccuracy": round(baseline_accuracy, 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1Score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "rocAuc": round(float(roc_auc_score(y_test, y_prob)), 4),
        },
        "confusionMatrix": {
            "trueNegative": tn,
            "falsePositive": fp,
            "falseNegative": fn,
            "truePositive": tp,
        },
        "rocCurve": downsample_curve(fpr, tpr),
        "precisionRecallCurve": downsample_curve(pr_recall, pr_precision),
        "split": {
            "strategy": "GroupShuffleSplit (80/20 by customer_id)",
            "totalSessions": int(len(df)),
            "trainSessions": int(len(train_df)),
            "testSessions": int(len(test_df)),
            "uniqueCustomersTotal": int(df[GROUP_COLUMN].nunique()),
            "uniqueCustomersTrain": int(train_df[GROUP_COLUMN].nunique()),
            "uniqueCustomersTest": int(test_df[GROUP_COLUMN].nunique()),
            "trainAbandonmentRate": round(float(y_train.mean()), 4),
            "testAbandonmentRate": round(float(y_test.mean()), 4),
        },
        "hyperparameters": hyperparameters,
    }

    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    (MODELS_DIR / "model_metrics.json").write_text(
        json.dumps(metrics_payload, indent=2), encoding="utf-8"
    )
    (MODELS_DIR / "feature_importance.json").write_text(
        json.dumps(
            {
                "modelVersion": MODEL_VERSION,
                "features": feature_importance_list,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (MODELS_DIR / "feature_schema.json").write_text(
        json.dumps(
            {
                "modelVersion": MODEL_VERSION,
                "inputName": "float_input",
                "featureOrder": FEATURE_COLUMNS,
                "excludedColumns": EXCLUDED_COLUMNS,
                "targetColumn": TARGET_COLUMN,
                "groupColumn": GROUP_COLUMN,
                "missingValueHandling": "float32 NaN imputed via training median SimpleImputer",
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    print(
        f"Evaluation complete | Accuracy={metrics_payload['metrics']['accuracy']} "
        f"ROC-AUC={metrics_payload['metrics']['rocAuc']} "
        f"F1={metrics_payload['metrics']['f1Score']}"
    )


if __name__ == "__main__":
    evaluate()
