"""Evaluate the saved Bengaluru House Price Prediction pipeline on the test split."""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

from train import FEATURE_COLUMNS, TARGET_COLUMN


def evaluate_saved_model() -> dict[str, float]:
    """Load processed data and saved pipeline, then evaluate on the held-out test set."""
    base_dir = Path(__file__).resolve().parents[1]
    processed_csv = base_dir / "data" / "processed" / "bengaluru_cleaned.csv"
    model_path = base_dir / "artifacts" / "best_model_pipeline.joblib"

    df = pd.read_csv(processed_csv)
    _, test_df = train_test_split(df, test_size=0.2, random_state=42)

    pipeline = joblib.load(model_path)
    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN].to_numpy()
    y_pred = pipeline.predict(X_test)

    metrics = {
        "test_samples": int(len(y_test)),
        "mae": round(float(mean_absolute_error(y_test, y_pred)), 4),
        "rmse": round(float(np.sqrt(mean_squared_error(y_test, y_pred))), 4),
        "r2": round(float(r2_score(y_test, y_pred)), 4),
    }
    return metrics


if __name__ == "__main__":
    result = evaluate_saved_model()
    print(json.dumps(result, indent=2))
