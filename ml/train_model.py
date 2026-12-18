"""
Trains the RandomForestClassifier abandonment prediction pipeline strictly on
the group-aware training split and persists the fitted artifact.
"""

from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

from preprocess import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    build_preprocessor,
    group_aware_split,
)

DATASET_PATH = Path(__file__).parent / "datasets" / "customer_journeys_labeled.csv"
ARTIFACT_PATH = Path(__file__).parent / "artifacts" / "abandonment_model.joblib"

HYPERPARAMETERS = {
    "n_estimators": 200,
    "max_depth": 12,
    "min_samples_split": 10,
    "min_samples_leaf": 4,
    "random_state": 42,
}


def train() -> None:
    df = pd.read_csv(DATASET_PATH)
    train_df, test_df = group_aware_split(df, test_size=0.20, random_state=42)

    X_train = train_df[FEATURE_COLUMNS].astype("float32")
    y_train = train_df[TARGET_COLUMN].astype(int)

    preprocessor = build_preprocessor()
    classifier = RandomForestClassifier(**HYPERPARAMETERS, n_jobs=-1)

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", classifier),
        ]
    )
    pipeline.fit(X_train, y_train)

    ARTIFACT_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": pipeline,
            "feature_columns": FEATURE_COLUMNS,
            "hyperparameters": HYPERPARAMETERS,
            "train_size": len(train_df),
            "test_size": len(test_df),
        },
        ARTIFACT_PATH,
    )

    print(
        f"Trained RandomForestClassifier on {len(train_df)} sessions "
        f"(held-out test: {len(test_df)} sessions) -> {ARTIFACT_PATH}"
    )


if __name__ == "__main__":
    train()
