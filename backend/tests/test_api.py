"""Automated tests for the Flask Bengaluru House Price Prediction API."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app


@pytest.fixture()
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert "database" in data


def test_locations_endpoint(client):
    res = client.get("/api/locations")
    assert res.status_code == 200
    data = res.get_json()
    assert "locations" in data and len(data["locations"]) > 50
    assert "area_types" in data and len(data["area_types"]) >= 1


def test_predict_valid(client):
    payload = {
        "location": "Whitefield",
        "area_type": "Super built-up  Area",
        "total_sqft": 1500,
        "bhk": 3,
        "bath": 3,
        "balcony": 2,
    }
    res = client.post("/api/predict", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["predicted_price_lakhs"] > 0
    assert data["predicted_price_inr"] == pytest.approx(data["predicted_price_lakhs"] * 100000, rel=1e-2)
    assert data["price_per_sqft"] > 0
    assert "timestamp" in data
    assert "disclaimer" in data


def test_predict_missing_inputs(client):
    res = client.post("/api/predict", json={"location": "Whitefield"})
    assert res.status_code == 400
    assert "error" in res.get_json()


def test_predict_invalid_sqft_per_bhk(client):
    res = client.post(
        "/api/predict",
        json={
            "location": "Whitefield",
            "total_sqft": 400,
            "bhk": 4,
            "bath": 2,
        },
    )
    assert res.status_code == 400
    assert "300 sq.ft." in res.get_json()["error"]


def test_predict_unsupported_locality(client):
    res = client.post(
        "/api/predict",
        json={
            "location": "NonExistentLocalityXYZ",
            "total_sqft": 1200,
            "bhk": 2,
            "bath": 2,
        },
    )
    assert res.status_code == 400
    assert "Unsupported location" in res.get_json()["error"]


def test_analytics_and_model_info(client):
    res_a = client.get("/api/analytics")
    assert res_a.status_code == 200
    assert "locality_stats" in res_a.get_json()

    res_m = client.get("/api/model-info")
    assert res_m.status_code == 200
    data_m = res_m.get_json()
    assert len(data_m["models"]) == 5
    assert data_m["best_model"]


def test_history_graceful_when_db_offline(client):
    res = client.get("/api/history")
    assert res.status_code == 200
    data = res.get_json()
    assert "items" in data
    assert "db_available" in data
