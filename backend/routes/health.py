"""Health check endpoint verifying API, MongoDB Atlas, and loaded ML pipeline."""

from __future__ import annotations

from fastapi import APIRouter

from backend.database.mongo import mongo_manager
from backend.services.model_service import model_service
from backend.utils.constants import utc_iso

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check() -> dict:
    db_ok, db_error = await mongo_manager.ping()
    model_ok = model_service.loaded
    overall = "healthy" if (db_ok and model_ok) else "degraded"
    return {
        "status": overall,
        "api": "online",
        "database": "connected" if db_ok else "unavailable",
        "database_error": db_error,
        "model_loaded": model_ok,
        "model_version": model_service.model_version if model_ok else None,
        "model_algorithm": model_service.selected_algorithm if model_ok else None,
        "model_error": model_service.load_error,
        "timestamp": utc_iso(),
    }
