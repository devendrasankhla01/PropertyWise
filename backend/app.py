"""Flask application entry point for Bengaluru House Price Prediction API."""

from __future__ import annotations

import logging

from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from models.ml_loader import artifacts
from routes.api import api_bp

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


def create_app() -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=False,
    )

    app.register_blueprint(api_bp)

    # Preload ML artifacts at startup when available
    try:
        artifacts.get_pipeline()
        artifacts.get_locations()
        artifacts.get_analytics()
        artifacts.get_model_metrics()
    except FileNotFoundError as exc:
        logging.getLogger(__name__).warning("ML artifacts not preloaded: %s", exc)

    @app.get("/")
    def root():
        return jsonify({"service": "PropertyWise Bengaluru House Price API", "health": "/api/health"}), 200

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=(Config.FLASK_ENV == "development"),
        use_reloader=False,
    )
