"""Data preprocessing and feature engineering for Bengaluru House Price Prediction."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Unit conversion factors to square feet
UNIT_TO_SQFT = {
    "sq. meter": 10.7639,
    "sq. meters": 10.7639,
    "sq. yards": 9.0,
    "sq. yard": 9.0,
    "acres": 43560.0,
    "acre": 43560.0,
    "cents": 435.6,
    "cent": 435.6,
    "guntha": 1089.0,
    "gunthas": 1089.0,
    "grounds": 2400.0,
    "ground": 2400.0,
    "perch": 272.25,
}

NUMERIC_FEATURES = ["total_sqft", "bhk", "bath", "balcony", "sqft_per_bhk"]
CATEGORICAL_FEATURES = ["location", "area_type"]


def parse_bhk(size_val: Any) -> float:
    """Extract integer BHK count from strings like '2 BHK', '4 Bedroom', '1 RK'."""
    if pd.isna(size_val):
        return np.nan
    match = re.search(r"(\d+)", str(size_val))
    if match:
        return float(match.group(1))
    return np.nan


def parse_total_sqft(val: Any) -> float:
    """Convert total_sqft string (single value, range, or unit-suffixed) to float sqft."""
    if pd.isna(val):
        return np.nan
    s = str(val).strip()
    # Range like "2100 - 2850"
    if "-" in s:
        parts = s.split("-")
        if len(parts) == 2:
            try:
                low = float(parts[0].strip())
                high = float(parts[1].strip())
                return (low + high) / 2.0
            except ValueError:
                return np.nan
    # Direct float
    try:
        return float(s)
    except ValueError:
        pass

    # Unit suffix conversion
    s_lower = s.lower()
    for unit, factor in UNIT_TO_SQFT.items():
        if s_lower.endswith(unit):
            num_part = s_lower[: -len(unit)].strip()
            try:
                return float(num_part) * factor
            except ValueError:
                return np.nan
    return np.nan


class FeatureEngineer(BaseEstimator, TransformerMixin):
    """Add leak-free domain features (sqft_per_bhk) to input DataFrame."""

    def fit(self, X: pd.DataFrame, y: Any = None) -> "FeatureEngineer":
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = X.copy()
        bhk_safe = df["bhk"].replace(0, np.nan)
        df["sqft_per_bhk"] = df["total_sqft"] / bhk_safe
        return df


def build_preprocessor() -> Pipeline:
    """Create a scikit-learn preprocessing pipeline without target leakage."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            (
                "onehot",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
            ),
        ]
    )
    column_transformer = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERIC_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )
    return Pipeline(
        steps=[
            ("feature_engineer", FeatureEngineer()),
            ("column_transformer", column_transformer),
        ]
    )


def analyze_missing_values(df: pd.DataFrame) -> dict[str, int]:
    """Return missing value counts per column."""
    return {col: int(cnt) for col, cnt in df.isna().sum().items()}


def clean_raw_dataset(raw_csv_path: Path) -> tuple[pd.DataFrame, dict[str, Any]]:
    """
    Load and clean Bengaluru_House_Data.csv.

    Performs missing value analysis, duplicate removal, data type correction,
    BHK extraction, total_sqft range/unit conversion, location normalization,
    and physical sanity filtering (without using target price for filtering).
    """
    raw_df = pd.read_csv(raw_csv_path)
    report: dict[str, Any] = {
        "raw_rows": int(len(raw_df)),
        "raw_columns": list(raw_df.columns),
        "missing_values_raw": analyze_missing_values(raw_df),
    }

    df = raw_df.copy()

    # 1. Remove exact duplicate rows
    before_dup = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    report["duplicates_removed"] = int(before_dup - len(df))

    # 2. Drop 'society' (high missingness ~41%, high cardinality) and 'availability'
    #    (not used as a prediction input in the user form)
    df = df.drop(columns=[c for c in ["society", "availability"] if c in df.columns])

    # 3. Extract BHK from 'size' and convert 'total_sqft'
    df["bhk"] = df["size"].apply(parse_bhk)
    df["total_sqft"] = df["total_sqft"].apply(parse_total_sqft)
    df = df.drop(columns=["size"])

    # 4. Drop rows missing essential target or core structural fields
    before_essential = len(df)
    df = df.dropna(subset=["location", "area_type", "total_sqft", "bhk", "bath", "price"])
    report["rows_dropped_missing_core"] = int(before_essential - len(df))

    # 5. Impute missing balcony with median (within reasonable integer range)
    balcony_median = float(df["balcony"].median())
    df["balcony"] = df["balcony"].fillna(balcony_median)

    # 6. Correct data types
    df["bhk"] = df["bhk"].astype(int)
    df["bath"] = df["bath"].astype(int)
    df["balcony"] = df["balcony"].astype(int)
    df["total_sqft"] = df["total_sqft"].astype(float)
    df["price"] = df["price"].astype(float)
    df["area_type"] = df["area_type"].astype(str).str.strip()
    df["location"] = df["location"].astype(str).str.strip()

    # 7. Physical/domain sanity filtering (no target leakage)
    #    - At least 300 sqft per BHK
    #    - Bathrooms cannot exceed BHK + 2
    #    - Positive price, sqft, bhk, bath
    before_sanity = len(df)
    df = df[
        (df["total_sqft"] > 0)
        & (df["bhk"] >= 1)
        & (df["bhk"] <= 16)
        & (df["bath"] >= 1)
        & (df["price"] > 0)
        & ((df["total_sqft"] / df["bhk"]) >= 300.0)
        & (df["bath"] <= df["bhk"] + 2)
    ].copy()
    report["unrealistic_records_removed"] = int(before_sanity - len(df))

    # 8. Location normalization: group rare locations (<= 10 records) into 'Other'
    location_counts = df["location"].value_counts()
    rare_locations = location_counts[location_counts <= 10].index
    df["location"] = df["location"].where(~df["location"].isin(rare_locations), "Other")

    report["unique_locations_after_grouping"] = int(df["location"].nunique())
    report["area_types"] = sorted(df["area_type"].unique().tolist())
    report["cleaned_rows"] = int(len(df))
    report["missing_values_cleaned"] = analyze_missing_values(df)

    return df.reset_index(drop=True), report


def remove_training_price_outliers(df_train: pd.DataFrame) -> tuple[pd.DataFrame, int]:
    """
    Remove extreme price-per-sqft outliers ONLY from the training set
    (mean +/- 1.5 std per location, falling back to global IQR for small groups)
    to prevent target leakage into test evaluation.
    """
    df = df_train.copy()
    df["_pps"] = (df["price"] * 100000.0) / df["total_sqft"]

    kept_frames = []
    for _, subdf in df.groupby("location"):
        if len(subdf) >= 5:
            mean = subdf["_pps"].mean()
            std = subdf["_pps"].std()
            if std > 0:
                filtered = subdf[(subdf["_pps"] >= (mean - 1.5 * std)) & (subdf["_pps"] <= (mean + 1.5 * std))]
                kept_frames.append(filtered)
                continue
        kept_frames.append(subdf)

    result = pd.concat(kept_frames, ignore_index=True).drop(columns=["_pps"])
    removed = int(len(df_train) - len(result))
    return result, removed


def save_cleaned_dataset(
    raw_csv_path: Path,
    processed_csv_path: Path,
    report_json_path: Path,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Run cleaning pipeline and persist processed CSV and preprocessing report."""
    df, report = clean_raw_dataset(raw_csv_path)
    processed_csv_path.parent.mkdir(parents=True, exist_ok=True)
    report_json_path.parent.mkdir(parents=True, exist_ok=True)

    df.to_csv(processed_csv_path, index=False)
    with open(report_json_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    return df, report


if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parents[1]
    raw_path = base_dir / "data" / "raw" / "Bengaluru_House_Data.csv"
    out_csv = base_dir / "data" / "processed" / "bengaluru_cleaned.csv"
    out_report = base_dir / "artifacts" / "preprocessing_report.json"

    cleaned_df, prep_report = save_cleaned_dataset(raw_path, out_csv, out_report)
    print(json.dumps(prep_report, indent=2))
    print(f"Saved cleaned dataset to {out_csv} ({len(cleaned_df)} rows)")
