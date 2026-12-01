"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ClaimShield API"
    APP_VERSION: str = "1.0.0"

    MONGODB_URL: str = ""
    MONGODB_DATABASE: str = "claimshield"

    JWT_SECRET: str = "change-me-in-production-env"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 720

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    MODEL_JOBLIB_PATH: str = "../models/model_pipeline.joblib"
    MODEL_METADATA_PATH: str = "../models/model_metadata.json"
    MODEL_EVALUATION_PATH: str = "../models/model_evaluation.json"
    MODEL_COMPARISON_PATH: str = "../models/model_comparison.json"

    ADMIN_BOOTSTRAP_EMAIL: str = ""
    ADMIN_BOOTSTRAP_PASSWORD: str = ""
    ADMIN_BOOTSTRAP_NAME: str = "ClaimShield Administrator"

    AUTH_RATE_LIMIT_MAX_ATTEMPTS: int = 20
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 60

    def resolve_path(self, raw_path: str) -> Path:
        p = Path(raw_path)
        if p.is_absolute():
            return p
        candidate_backend = (BACKEND_DIR / p).resolve()
        if candidate_backend.exists():
            return candidate_backend
        candidate_root = (PROJECT_ROOT / p.name).resolve()
        if candidate_root.exists():
            return candidate_root
        return candidate_backend

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
