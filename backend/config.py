"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")


def _default_artifacts_dir() -> Path:
    local_bundle = BASE_DIR / "ml_artifacts"
    if local_bundle.exists():
        return local_bundle
    return PROJECT_ROOT / "ml" / "artifacts"


def _default_ml_src_dir() -> Path:
    local_bundle = BASE_DIR / "ml_src"
    if local_bundle.exists():
        return local_bundle
    return PROJECT_ROOT / "ml" / "src"


def _build_cors_origins() -> list[str]:
    origins = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    ]
    vercel_url = os.getenv("VERCEL_URL", "").strip()
    if vercel_url:
        origins.append(f"https://{vercel_url}")
    return origins


class Config:
    """Backend configuration."""

    PORT: int = int(os.getenv("PORT", "5000"))
    FLASK_ENV: str = os.getenv("FLASK_ENV", "development")
    MONGO_URI: str = os.getenv("MONGO_URI", "").strip()
    MONGO_DB_NAME: str = os.getenv("MONGO_DB_NAME", "propertywise").strip()
    CORS_ORIGINS: list[str] = _build_cors_origins()
    ML_ARTIFACTS_DIR: Path = Path(
        os.getenv("ML_ARTIFACTS_DIR", str(_default_artifacts_dir()))
    )
    ML_SRC_DIR: Path = _default_ml_src_dir()
