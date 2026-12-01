"""User notification center endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.get("")
async def list_notifications(
    unread_only: bool = Query(default=False),
    limit: int = Query(default=40, ge=1, le=100),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    uid = current_user["id"]
    query: dict[str, Any] = {"$or": [{"user_id": uid}, {"user_id": None}]}
    docs = await db.notifications.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)

    items = []
    unread_count = 0
    for d in docs:
        item = serialize_doc(d) or {}
        # For broadcast (user_id=None) check read_by list; for personal check is_read
        is_read = bool(item.get("is_read")) if item.get("user_id") == uid else (uid in item.get("read_by", []))
        item["is_read"] = is_read
        if not is_read:
            unread_count += 1
        if unread_only and is_read:
            continue
        items.append(item)

    return {"items": items, "unread_count": unread_count}


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, str]:
    db = _ensure_db()
    doc = await db.notifications.find_one({"id": notification_id})
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    uid = current_user["id"]
    if doc.get("user_id") == uid:
        await db.notifications.update_one({"id": notification_id}, {"$set": {"is_read": True}})
    else:
        await db.notifications.update_one({"id": notification_id}, {"$addToSet": {"read_by": uid}})
    return {"message": "Notification marked as read."}


@router.patch("/read-all")
async def mark_all_read(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    db = _ensure_db()
    uid = current_user["id"]
    await db.notifications.update_many({"user_id": uid}, {"$set": {"is_read": True}})
    await db.notifications.update_many({"user_id": None}, {"$addToSet": {"read_by": uid}})
    return {"message": "All notifications marked as read."}
