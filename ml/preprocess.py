"""
Feature schema, leakage-prevention rules, and group-aware train/test splitting.
"""

from typing import Tuple
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline

FEATURE_COLUMNS: list[str] = [
    "session_duration",
    "products_viewed",
    "search_count",
    "cart_value",
    "cart_items",
    "payment_failures",
    "delivery_charge",
    "checkout_attempts",
    "product_comparisons",
    "delivery_page_views",
    "checkout_duration",
]

EXCLUDED_COLUMNS: list[str] = [
    "customer_id",
    "session_id",
    "customer_feedback",
    "abandoned",
]

TARGET_COLUMN = "abandoned"
GROUP_COLUMN = "customer_id"


def group_aware_split(
    df: pd.DataFrame,
    test_size: float = 0.20,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Splits dataset by customer_id so the same customer never appears in both
    training and testing partitions.
    """
    splitter = GroupShuffleSplit(
        n_splits=1, test_size=test_size, random_state=random_state
    )
    train_idx, test_idx = next(
        splitter.split(df[FEATURE_COLUMNS], df[TARGET_COLUMN], groups=df[GROUP_COLUMN])
    )
    train_df = df.iloc[train_idx].copy()
    test_df = df.iloc[test_idx].copy()

    overlap = set(train_df[GROUP_COLUMN]).intersection(set(test_df[GROUP_COLUMN]))
    if overlap:
        raise AssertionError(f"Group leakage detected across {len(overlap)} customers.")

    return train_df, test_df


def build_preprocessor() -> Pipeline:
    """
    Missing value imputation fitted strictly on training data.
    Tree-based Random Forest does not require feature scaling.
    """
    return Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
        ]
    )
