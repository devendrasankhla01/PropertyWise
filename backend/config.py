"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")


class Config:
    """Backend configuration."""

    PORT: int = int(os.getenv("PORT", "5000"))
    FLASK_ENV: str = os.getenv("FLASK_ENV", "development")
    MONGO_URI: str = os.getenv("MONGO_URI", "").strip()
    MONGO_DB_NAME: str = os.getenv("MONGO_DB_NAME", "propertywise").strip()
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    ]
    ML_ARTIFACTS_DIR: Path = Path(
        os.getenv("ML_ARTIFACTS_DIR", str(PROJECT_ROOT / "ml" / "artifacts"))
    )
    ML_SRC_DIR: Path = PROJECT_ROOT / "ml" / "src"
