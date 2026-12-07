"""Train and compare regression models for Bengaluru House Price Prediction."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, KFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeRegressor

from preprocessing import (
    CATEGORICAL_FEATURES,
    NUMERIC_FEATURES,
    build_preprocessor,
    remove_training_price_outliers,
    save_cleaned_dataset,
)

FEATURE_COLUMNS = ["location", "area_type", "total_sqft", "bhk", "bath", "balcony"]
TARGET_COLUMN = "price"


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    """Compute MAE, RMSE, and R2 score."""
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "r2": round(r2, 4),
    }


def extract_feature_importance(pipeline: Pipeline) -> list[dict[str, Any]]:
    """Extract top feature importances or absolute coefficients from a fitted pipeline."""
    preprocessor = pipeline.named_steps["preprocessor"]
    col_transformer = preprocessor.named_steps["column_transformer"]
    model = pipeline.named_steps["model"]

    cat_encoder = col_transformer.named_transformers_["cat"].named_steps["onehot"]
    cat_names = list(cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES))
    feature_names = NUMERIC_FEATURES + cat_names

    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
    elif hasattr(model, "coef_"):
        coefs = np.abs(model.coef_)
        total = coefs.sum()
        importances = coefs / total if total > 0 else coefs
    else:
        return []

    paired = [
        {"feature": name, "importance": round(float(val), 5)}
        for name, val in zip(feature_names, importances)
    ]
    paired.sort(key=lambda x: x["importance"], reverse=True)
    return paired[:20]


def generate_eda_and_model_plots(
    df: pd.DataFrame,
    model_results: list[dict[str, Any]],
    plots_dir: Path,
) -> None:
    """Generate EDA and model comparison charts using Matplotlib and Seaborn."""
    plots_dir.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid")

    # 1. Price distribution (capped at 98th percentile for readability)
    fig, ax = plt.subplots(figsize=(8, 5))
    cap = df["price"].quantile(0.98)
    sns.histplot(df[df["price"] <= cap]["price"], bins=40, kde=True, ax=ax, color="#0f172a")
    ax.set_title("Bengaluru Property Price Distribution (<= 98th Percentile)")
    ax.set_xlabel("Price (INR Lakhs)")
    ax.set_ylabel("Count")
    fig.tight_layout()
    fig.savefig(plots_dir / "price_distribution.png", dpi=150)
    plt.close(fig)

    # 2. Top 12 locations by average price per sqft
    df_pps = df.copy()
    df_pps["price_per_sqft"] = (df_pps["price"] * 100000.0) / df_pps["total_sqft"]
    top_locs = (
        df_pps[df_pps["location"] != "Other"]
        .groupby("location")["price_per_sqft"]
        .agg(["mean", "count"])
        .query("count >= 20")
        .sort_values("mean", ascending=False)
        .head(12)
    )
    fig, ax = plt.subplots(figsize=(9, 5))
    sns.barplot(x=top_locs["mean"], y=top_locs.index, ax=ax, color="#0d9488")
    ax.set_title("Top 12 Localities by Mean Price per Sq.Ft. (>= 20 listings)")
    ax.set_xlabel("Mean Price per Sq.Ft. (INR)")
    ax.set_ylabel("Locality")
    fig.tight_layout()
    fig.savefig(plots_dir / "top_locations_pps.png", dpi=150)
    plt.close(fig)

    # 3. Correlation heatmap of numerical features
    fig, ax = plt.subplots(figsize=(7, 5))
    num_df = df[["total_sqft", "bhk", "bath", "balcony", "price"]].copy()
    num_df["sqft_per_bhk"] = num_df["total_sqft"] / num_df["bhk"]
    sns.heatmap(num_df.corr(), annot=True, fmt=".2f", cmap="Blues", ax=ax)
    ax.set_title("Feature Correlation Matrix")
    fig.tight_layout()
    fig.savefig(plots_dir / "correlation_heatmap.png", dpi=150)
    plt.close(fig)

    # 4. Model R2 comparison
    fig, ax = plt.subplots(figsize=(8, 4.5))
    names = [r["model_name"] for r in model_results]
    r2_scores = [r["test_metrics"]["r2"] for r in model_results]
    sns.barplot(x=r2_scores, y=names, ax=ax, color="#1e293b")
    ax.set_xlim(0, 1.0)
    ax.set_title("Regression Model Comparison (Test R² Score)")
    ax.set_xlabel("Test R² Score")
    ax.set_ylabel("Model")
    fig.tight_layout()
    fig.savefig(plots_dir / "model_comparison.png", dpi=150)
    plt.close(fig)


def build_analytics_summary(df: pd.DataFrame) -> dict[str, Any]:
    """Compute dataset-derived locality statistics and price distributions."""
    df_calc = df.copy()
    df_calc["price_per_sqft"] = (df_calc["price"] * 100000.0) / df_calc["total_sqft"]

    # Locality-wise stats
    locality_stats = []
    for loc, grp in df_calc.groupby("location"):
        locality_stats.append(
            {
                "location": str(loc),
                "listing_count": int(len(grp)),
                "avg_price_lakhs": round(float(grp["price"].mean()), 2),
                "median_price_lakhs": round(float(grp["price"].median()), 2),
                "min_price_lakhs": round(float(grp["price"].min()), 2),
                "max_price_lakhs": round(float(grp["price"].max()), 2),
                "avg_price_per_sqft": round(float(grp["price_per_sqft"].mean()), 2),
                "median_price_per_sqft": round(float(grp["price_per_sqft"].median()), 2),
                "avg_sqft": round(float(grp["total_sqft"].mean()), 1),
            }
        )
    locality_stats.sort(key=lambda x: x["listing_count"], reverse=True)

    # Price distribution bins (Lakhs)
    bins = [0, 40, 60, 80, 100, 150, 200, 300, 500, float("inf")]
    labels = ["<40L", "40-60L", "60-80L", "80-100L", "100-150L", "150-200L", "200-300L", "300-500L", "500L+"]
    binned = pd.cut(df_calc["price"], bins=bins, labels=labels, right=False)
    dist_counts = binned.value_counts().reindex(labels, fill_value=0)
    price_distribution = [
        {"range": str(label), "count": int(cnt)} for label, cnt in dist_counts.items()
    ]

    # BHK distribution
    bhk_dist = (
        df_calc[df_calc["bhk"] <= 6]
        .groupby("bhk")["price"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )
    bhk_summary = [
        {
            "bhk": int(row["bhk"]),
            "count": int(row["count"]),
            "avg_price_lakhs": round(float(row["mean"]), 2),
            "median_price_lakhs": round(float(row["median"]), 2),
        }
        for _, row in bhk_dist.iterrows()
    ]

    # Area type summary
    area_summary = [
        {
            "area_type": str(at),
            "count": int(len(grp)),
            "avg_price_lakhs": round(float(grp["price"].mean()), 2),
            "avg_price_per_sqft": round(float(grp["price_per_sqft"].mean()), 2),
        }
        for at, grp in df_calc.groupby("area_type")
    ]

    return {
        "dataset_overview": {
            "total_records": int(len(df_calc)),
            "unique_locations": int(df_calc["location"].nunique()),
            "avg_price_lakhs": round(float(df_calc["price"].mean()), 2),
            "median_price_lakhs": round(float(df_calc["price"].median()), 2),
            "avg_price_per_sqft": round(float(df_calc["price_per_sqft"].mean()), 2),
            "avg_total_sqft": round(float(df_calc["total_sqft"].mean()), 1),
        },
        "price_distribution": price_distribution,
        "bhk_summary": bhk_summary,
        "area_type_summary": area_summary,
        "locality_stats": locality_stats,
    }


def train_and_evaluate() -> dict[str, Any]:
    """Run full preprocessing, train 5 models with CV & tuning, evaluate, and save artifacts."""
    base_dir = Path(__file__).resolve().parents[1]
    raw_csv = base_dir / "data" / "raw" / "Bengaluru_House_Data.csv"
    processed_csv = base_dir / "data" / "processed" / "bengaluru_cleaned.csv"
    artifacts_dir = base_dir / "artifacts"
    artifacts_dir.mkdir(parents=True, exist_ok=True)

    # 1. Clean raw dataset
    df, prep_report = save_cleaned_dataset(
        raw_csv,
        processed_csv,
        artifacts_dir / "preprocessing_report.json",
    )

    # 2. Train / test split BEFORE any price-based outlier filtering to prevent target leakage
    train_df, test_df = train_test_split(df, test_size=0.2, random_state=42)
    train_df_clean, train_outliers_removed = remove_training_price_outliers(train_df)

    X_train = train_df_clean[FEATURE_COLUMNS]
    y_train = train_df_clean[TARGET_COLUMN].to_numpy()
    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN].to_numpy()

    cv = KFold(n_splits=3, shuffle=True, random_state=42)

    model_specs = [
        {
            "name": "Linear Regression",
            "estimator": LinearRegression(),
            "param_grid": {},
        },
        {
            "name": "Ridge Regression",
            "estimator": Ridge(random_state=42),
            "param_grid": {"model__alpha": [0.1, 1.0, 10.0]},
        },
        {
            "name": "Decision Tree Regressor",
            "estimator": DecisionTreeRegressor(random_state=42),
            "param_grid": {
                "model__max_depth": [8, 14],
                "model__min_samples_leaf": [3, 8],
            },
        },
        {
            "name": "Random Forest Regressor",
            "estimator": RandomForestRegressor(random_state=42, n_jobs=-1),
            "param_grid": {
                "model__n_estimators": [120],
                "model__max_depth": [15, None],
                "model__min_samples_leaf": [2, 4],
            },
        },
        {
            "name": "Gradient Boosting Regressor",
            "estimator": GradientBoostingRegressor(random_state=42),
            "param_grid": {
                "model__n_estimators": [150],
                "model__learning_rate": [0.08],
                "model__max_depth": [3, 5],
            },
        },
    ]

    results: list[dict[str, Any]] = []
    fitted_pipelines: dict[str, Pipeline] = {}

    for spec in model_specs:
        name = spec["name"]
        print(f"Training {name}...", flush=True)
        pipeline = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("model", spec["estimator"]),
            ]
        )

        search = GridSearchCV(
            estimator=pipeline,
            param_grid=spec["param_grid"],
            cv=cv,
            scoring="neg_root_mean_squared_error",
            n_jobs=1,
            refit=True,
        )
        search.fit(X_train, y_train)
        best_pipe = search.best_estimator_
        cv_rmse = float(-search.best_score_)

        y_pred_test = best_pipe.predict(X_test)
        test_metrics = compute_metrics(y_test, y_pred_test)

        # Clean param names for display
        clean_params = {
            k.replace("model__", ""): v for k, v in search.best_params_.items()
        }

        results.append(
            {
                "model_name": name,
                "best_params": clean_params,
                "cv_rmse": round(cv_rmse, 4),
                "test_metrics": test_metrics,
            }
        )
        fitted_pipelines[name] = best_pipe

    # Select best model by highest test R2 (lowest test RMSE)
    best_result = max(results, key=lambda r: r["test_metrics"]["r2"])
    best_model_name = best_result["model_name"]
    best_pipeline = fitted_pipelines[best_model_name]

    # Save best pipeline
    model_path = artifacts_dir / "best_model_pipeline.joblib"
    joblib.dump(best_pipeline, model_path)

    # Extract feature importance for the best model
    feature_importance = extract_feature_importance(best_pipeline)

    # Save locations & area types
    locations = sorted([loc for loc in df["location"].unique().tolist() if loc != "Other"])
    locations.append("Other")
    area_types = sorted(df["area_type"].unique().tolist())

    with open(artifacts_dir / "locations.json", "w", encoding="utf-8") as f:
        json.dump({"locations": locations, "area_types": area_types}, f, indent=2)

    # Save analytics summary
    analytics = build_analytics_summary(df)
    with open(artifacts_dir / "analytics_summary.json", "w", encoding="utf-8") as f:
        json.dump(analytics, f, indent=2)

    # Generate EDA & model comparison plots
    generate_eda_and_model_plots(df, results, artifacts_dir / "eda")

    # Save full model metrics & metadata
    metrics_payload = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "source": "Bengaluru_House_Data.csv",
            "raw_rows": prep_report["raw_rows"],
            "cleaned_rows": prep_report["cleaned_rows"],
            "train_rows_before_outlier_filter": int(len(train_df)),
            "train_outliers_removed": train_outliers_removed,
            "train_rows_used": int(len(train_df_clean)),
            "test_rows": int(len(test_df)),
            "features": FEATURE_COLUMNS,
            "engineered_features": ["sqft_per_bhk"],
            "target": "price (INR Lakhs)",
        },
        "best_model": best_model_name,
        "models": results,
        "feature_importance": feature_importance,
    }
    with open(artifacts_dir / "model_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    print(f"\nBest model: {best_model_name} (Test R2={best_result['test_metrics']['r2']}, RMSE={best_result['test_metrics']['rmse']}L, MAE={best_result['test_metrics']['mae']}L)")
    return metrics_payload


if __name__ == "__main__":
    train_and_evaluate()
