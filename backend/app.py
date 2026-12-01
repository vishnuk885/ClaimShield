"""Main FastAPI application entry point for ClaimShield."""

from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure project root is on sys.path so ml_core.features resolves identically regardless of CWD
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.database.mongo import mongo_manager
from backend.routes import (
    admin,
    analytics,
    auth,
    claims,
    health,
    investigations,
    models as model_routes,
    notifications,
    predictions,
    reports,
)
from backend.services.model_service import model_service
from backend.utils.config import get_settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("claimshield.app")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    logger.info("Starting ClaimShield API...")
    await mongo_manager.connect()
    model_service.load()

    # Record active model version metadata in MongoDB when connected
    if mongo_manager.connected and mongo_manager.db is not None and model_service.loaded and model_service.metadata:
        try:
            await mongo_manager.db.model_versions.update_one(
                {"model_version": model_service.model_version},
                {"$set": {**model_service.metadata, "is_active": True}},
                upsert=True,
            )
        except Exception as exc:
            logger.warning("Could not upsert model_versions record: %s", exc)

    yield

    logger.info("Shutting down ClaimShield API...")
    await mongo_manager.close()


settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Healthcare Insurance Claim Fraud Detection API backed by scikit-learn/XGBoost joblib pipeline and MongoDB Atlas.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(predictions.router)
app.include_router(claims.router)
app.include_router(investigations.router)
app.include_router(analytics.router)
app.include_router(model_routes.router)
app.include_router(notifications.router)
app.include_router(reports.router)
app.include_router(admin.router)
