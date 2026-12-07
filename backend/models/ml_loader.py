"""Singleton loader for trained ML pipeline and precomputed metadata artifacts."""

from __future__ import annotations

import json
import sys
from typing import Any

import joblib

from config import Config


class ModelArtifacts:
    """Loads and caches the Joblib pipeline and JSON metadata at startup."""

    def __init__(self) -> None:
        self._pipeline = None
        self._locations_data: dict[str, Any] | None = None
        self._analytics_data: dict[str, Any] | None = None
        self._model_metrics: dict[str, Any] | None = None

    def _ensure_ml_src_on_path(self) -> None:
        ml_src = str(Config.ML_SRC_DIR)
        if ml_src not in sys.path:
            sys.path.insert(0, ml_src)

    def get_pipeline(self):
        if self._pipeline is None:
            self._ensure_ml_src_on_path()
            model_file = Config.ML_ARTIFACTS_DIR / "best_model_pipeline.joblib"
            if not model_file.exists():
                raise FileNotFoundError(
                    f"Trained model pipeline not found at {model_file}. Run ml/src/train.py first."
                )
            self._pipeline = joblib.load(model_file)
        return self._pipeline

    def get_locations(self) -> dict[str, Any]:
        if self._locations_data is None:
            path = Config.ML_ARTIFACTS_DIR / "locations.json"
            with open(path, "r", encoding="utf-8") as f:
                self._locations_data = json.load(f)
        return self._locations_data

    def get_analytics(self) -> dict[str, Any]:
        if self._analytics_data is None:
            path = Config.ML_ARTIFACTS_DIR / "analytics_summary.json"
            with open(path, "r", encoding="utf-8") as f:
                self._analytics_data = json.load(f)
        return self._analytics_data

    def get_model_metrics(self) -> dict[str, Any]:
        if self._model_metrics is None:
            path = Config.ML_ARTIFACTS_DIR / "model_metrics.json"
            with open(path, "r", encoding="utf-8") as f:
                self._model_metrics = json.load(f)
        return self._model_metrics


artifacts = ModelArtifacts()
