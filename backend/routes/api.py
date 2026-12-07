"""REST API routes for Bengaluru House Price Prediction."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from database.mongo import mongo_manager
from models.ml_loader import artifacts
from services.prediction_service import ValidationError, run_prediction

api_bp = Blueprint("api", __name__, url_prefix="/api")


@api_bp.get("/health")
def health_check():
    """Check backend, ML model, and MongoDB availability."""
    model_loaded = True
    model_error = None
    try:
        artifacts.get_pipeline()
    except Exception as exc:  # noqa: BLE001
        model_loaded = False
        model_error = str(exc)

    db_status = mongo_manager.check_status()
    status_code = 200 if model_loaded else 503
    return (
        jsonify(
            {
                "status": "ok" if model_loaded else "degraded",
                "model_loaded": model_loaded,
                "model_error": model_error,
                "database": db_status,
            }
        ),
        status_code,
    )


@api_bp.get("/locations")
def get_locations():
    """Return supported Bengaluru localities and area types."""
    data = artifacts.get_locations()
    return jsonify(data), 200


@api_bp.post("/predict")
def predict():
    """Validate property details and return ML price prediction."""
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid or missing JSON payload."}), 400

    try:
        result = run_prediction(payload)
        return jsonify(result), 200
    except ValidationError as exc:
        return jsonify({"error": str(exc)}), 400


@api_bp.get("/analytics")
def get_analytics():
    """Return dataset-derived locality statistics and price distributions."""
    data = artifacts.get_analytics()
    return jsonify(data), 200


@api_bp.get("/model-info")
def get_model_info():
    """Return trained model metrics, dataset summary, and feature importances."""
    data = artifacts.get_model_metrics()
    return jsonify(data), 200


@api_bp.get("/history")
def get_history():
    """Return saved prediction history from MongoDB (or graceful fallback)."""
    limit_arg = request.args.get("limit", default="50")
    try:
        limit = max(1, min(int(limit_arg), 200))
    except ValueError:
        return jsonify({"error": "limit query parameter must be an integer."}), 400

    history = mongo_manager.get_history(limit=limit)
    return jsonify(history), 200


@api_bp.delete("/history/<record_id>")
def delete_history(record_id: str):
    """Delete a saved prediction record by ID."""
    res = mongo_manager.delete_prediction(record_id)
    if res.get("deleted"):
        return jsonify({"deleted": True, "id": record_id}), 200
    return jsonify({"deleted": False, "error": res.get("error", "Delete failed")}), res.get("status_code", 500)
