"""Audit logging and operational notification service."""

from __future__ import annotations

import uuid
from typing import Any

from backend.database.mongo import mongo_manager
from backend.utils.constants import utc_iso


async def log_audit(
    action: str,
    actor_id: str | None,
    actor_email: str | None,
    actor_role: str | None,
    resource_type: str,
    resource_id: str | None = None,
    details: dict[str, Any] | None = None,
) -> None:
    if mongo_manager.db is None:
        return
    try:
        await mongo_manager.db.audit_logs.insert_one(
            {
                "id": str(uuid.uuid4()),
                "action": action,
                "actor_id": actor_id,
                "actor_email": actor_email,
                "actor_role": actor_role,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "details": details or {},
                "created_at": utc_iso(),
            }
        )
    except Exception:
        # Audit write should not hide primary error handling, though DB errors surface on primary ops
        pass


async def create_notification(
    title: str,
    message: str,
    category: str = "SYSTEM",
    severity: str = "INFO",
    user_id: str | None = None,
    link: str | None = None,
) -> None:
    """Create a notification for a specific user or broadcast (user_id=None)."""
    if mongo_manager.db is None:
        return
    try:
        await mongo_manager.db.notifications.insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "title": title,
                "message": message,
                "category": category,
                "severity": severity,
                "link": link,
                "is_read": False,
                "read_by": [],
                "created_at": utc_iso(),
            }
        )
    except Exception:
        pass
