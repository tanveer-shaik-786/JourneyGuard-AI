"""
Exports the fitted Scikit-learn preprocessing + RandomForest pipeline to ONNX
and verifies numerical prediction parity between Python and ONNX Runtime.
"""

from pathlib import Path
import joblib
import numpy as np
import onnxruntime as ort
import pandas as pd
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType

from preprocess import FEATURE_COLUMNS, group_aware_split

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = Path(__file__).parent / "datasets" / "customer_journeys_labeled.csv"
ARTIFACT_PATH = Path(__file__).parent / "artifacts" / "abandonment_model.joblib"
ONNX_OUTPUT_PATH = BASE_DIR / "models" / "abandonment_model.onnx"


def export_and_verify() -> None:
    bundle = joblib.load(ARTIFACT_PATH)
    pipeline = bundle["pipeline"]
    classifier = pipeline.named_steps["classifier"]

    initial_types = [("float_input", FloatTensorType([None, len(FEATURE_COLUMNS)]))]
    onnx_model = convert_sklearn(
        pipeline,
        initial_types=initial_types,
        target_opset=17,
        options={id(classifier): {"zipmap": False}},
    )

    ONNX_OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    ONNX_OUTPUT_PATH.write_bytes(onnx_model.SerializeToString())

    # Verify parity against held-out test records (including rows with NaNs)
    df = pd.read_csv(DATASET_PATH)
    _, test_df = group_aware_split(df, test_size=0.20, random_state=42)
    X_sample = test_df[FEATURE_COLUMNS].iloc[:250].to_numpy(dtype=np.float32)

    sk_probs = pipeline.predict_proba(
        test_df[FEATURE_COLUMNS].iloc[:250].astype("float32")
    )[:, 1]

    session = ort.InferenceSession(
        str(ONNX_OUTPUT_PATH), providers=["CPUExecutionProvider"]
    )
    input_name = session.get_inputs()[0].name
    outputs = session.run(None, {input_name: X_sample})
    onnx_probs = np.asarray(outputs[1], dtype=np.float32)[:, 1]

    max_diff = float(np.max(np.abs(sk_probs - onnx_probs)))
    if max_diff > 1e-4:
        raise AssertionError(
            f"ONNX parity check failed: max probability diff {max_diff} > 1e-4"
        )

    print(
        f"Exported ONNX pipeline -> {ONNX_OUTPUT_PATH} "
        f"(verified 250 test samples, max probability diff: {max_diff:.2e})"
    )


if __name__ == "__main__":
    export_and_verify()
