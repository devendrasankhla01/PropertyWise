"""Standalone inference helper for Bengaluru House Price Prediction."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import pandas as pd


def predict_price(
    location: str,
    total_sqft: float,
    bhk: int,
    bath: int,
    balcony: int = 1,
    area_type: str = "Super built-up  Area",
    model_path: Path | None = None,
) -> dict[str, Any]:
    """Predict Bengaluru property price (INR Lakhs & INR) using the saved Joblib pipeline."""
    if model_path is None:
        model_path = Path(__file__).resolve().parents[1] / "artifacts" / "best_model_pipeline.joblib"

    pipeline = joblib.load(model_path)
    input_df = pd.DataFrame(
        [
            {
                "location": location,
                "area_type": area_type,
                "total_sqft": float(total_sqft),
                "bhk": int(bhk),
                "bath": int(bath),
                "balcony": int(balcony),
            }
        ]
    )
    pred_lakhs = float(pipeline.predict(input_df)[0])
    pred_lakhs = max(pred_lakhs, 1.0)
    pred_inr = pred_lakhs * 100000.0
    price_per_sqft = pred_inr / float(total_sqft)

    return {
        "predicted_price_lakhs": round(pred_lakhs, 2),
        "predicted_price_inr": round(pred_inr, 2),
        "price_per_sqft": round(price_per_sqft, 2),
    }


if __name__ == "__main__":
    sample = predict_price(
        location="Whitefield",
        total_sqft=1500,
        bhk=3,
        bath=3,
        balcony=2,
        area_type="Super built-up  Area",
    )
    print(sample)
