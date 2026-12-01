"""MongoDB Atlas asynchronous client management, index creation, and admin bootstrap."""

from __future__ import annotations

import logging
import uuid
from typing import Any

from pymongo import ASCENDING, DESCENDING, AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from backend.utils.config import get_settings
from backend.utils.constants import UserRole, utc_iso
from backend.utils.security import hash_password

logger = logging.getLogger("claimshield.db")


class MongoManager:
    client: AsyncMongoClient | None = None
    db: AsyncDatabase | None = None
    connected: bool = False
    last_error: str | None = None

    async def connect(self) -> None:
        settings = get_settings()
        if not settings.MONGODB_URL or "YOUR_MONGODB" in settings.MONGODB_URL:
            self.connected = False
            self.last_error = "MONGODB_URL is not configured."
            logger.warning("MONGODB_URL is not configured; database disabled.")
            return
        try:
            self.client = AsyncMongoClient(
                settings.MONGODB_URL,
                serverSelectionTimeoutMS=8000,
                connectTimeoutMS=8000,
            )
            self.db = self.client[settings.MONGODB_DATABASE]
            await self.client.admin.command("ping")
            self.connected = True
            self.last_error = None
            await self.ensure_indexes()
            await self.bootstrap_first_admin()
            logger.info("Connected to MongoDB Atlas database '%s'.", settings.MONGODB_DATABASE)
        except Exception as exc:
            self.connected = False
            self.last_error = str(exc)
            logger.error("Failed to connect to MongoDB Atlas: %s", exc)

    async def close(self) -> None:
        if self.client is not None:
            await self.client.close()
            self.client = None
            self.db = None
            self.connected = False

    async def ping(self) -> tuple[bool, str | None]:
        if self.client is None or self.db is None:
            return False, self.last_error or "Database client not initialized."
        try:
            await self.client.admin.command("ping")
            self.connected = True
            self.last_error = None
            return True, None
        except PyMongoError as exc:
            self.connected = False
            self.last_error = str(exc)
            return False, str(exc)

    async def ensure_indexes(self) -> None:
        if self.db is None:
            return
        await self.db.users.create_index([("email", ASCENDING)], unique=True)
        await self.db.users.create_index([("id", ASCENDING)], unique=True)

        await self.db.claims.create_index([("id", ASCENDING)], unique=True)
        await self.db.claims.create_index([("claim_id", ASCENDING)], unique=True)
        await self.db.claims.create_index([("status", ASCENDING), ("created_at", DESCENDING)])
        await self.db.claims.create_index([("provider_type", ASCENDING), ("provider_specialty", ASCENDING)])

        await self.db.predictions.create_index([("id", ASCENDING)], unique=True)
        await self.db.predictions.create_index([("created_at", DESCENDING)])
        await self.db.predictions.create_index([("claim_record_id", ASCENDING)])
        await self.db.predictions.create_index([("risk_category", ASCENDING)])

        await self.db.investigations.create_index([("id", ASCENDING)], unique=True)
        await self.db.investigations.create_index([("claim_record_id", ASCENDING)])
        await self.db.investigations.create_index([("status", ASCENDING), ("priority", ASCENDING)])

        await self.db.notifications.create_index([("id", ASCENDING)], unique=True)
        await self.db.notifications.create_index([("user_id", ASCENDING), ("is_read", ASCENDING), ("created_at", DESCENDING)])

        await self.db.reports.create_index([("id", ASCENDING)], unique=True)
        await self.db.reports.create_index([("created_at", DESCENDING)])

        await self.db.audit_logs.create_index([("created_at", DESCENDING)])
        await self.db.audit_logs.create_index([("actor_id", ASCENDING)])

        await self.db.model_versions.create_index([("model_version", ASCENDING)], unique=True)

        await self.db.revoked_tokens.create_index([("jti", ASCENDING)], unique=True)
        await self.db.revoked_tokens.create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)

    async def bootstrap_first_admin(self) -> None:
        if self.db is None:
            return
        settings = get_settings()
        if not settings.ADMIN_BOOTSTRAP_EMAIL or not settings.ADMIN_BOOTSTRAP_PASSWORD:
            return
        existing_admin = await self.db.users.find_one({"role": UserRole.ADMIN.value})
        if existing_admin is not None:
            return
        email = settings.ADMIN_BOOTSTRAP_EMAIL.strip().lower()
        existing_email = await self.db.users.find_one({"email": email})
        if existing_email is not None:
            return
        now = utc_iso()
        await self.db.users.insert_one(
            {
                "id": str(uuid.uuid4()),
                "full_name": settings.ADMIN_BOOTSTRAP_NAME,
                "email": email,
                "password_hash": hash_password(settings.ADMIN_BOOTSTRAP_PASSWORD),
                "role": UserRole.ADMIN.value,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            }
        )
        logger.info("Bootstrapped initial ADMIN user: %s", email)


mongo_manager = MongoManager()


def get_db() -> AsyncDatabase:
    if mongo_manager.db is None:
        raise RuntimeError("MongoDB database is not connected.")
    return mongo_manager.db


def serialize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if doc is None:
        return None
    clean = {k: v for k, v in doc.items() if k != "_id"}
    return clean
