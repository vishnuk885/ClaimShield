"""Investigation case management routes with RBAC decision controls."""

from __future__ import annotations

import math
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user, require_roles
from backend.schemas.investigation import (
    InvestigationCreate,
    InvestigationDecisionRequest,
    InvestigationNoteRequest,
    InvestigationUpdate,
)
from backend.services.audit_service import create_notification, log_audit
from backend.utils.constants import UserRole, utc_iso

router = APIRouter(prefix="/api/investigations", tags=["Investigations"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.get("")
async def list_investigations(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    inv_status: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    query: dict[str, Any] = {}
    if inv_status:
        query["status"] = inv_status
    if priority:
        query["priority"] = priority

    total = await db.investigations.count_documents(query)
    skip = (page - 1) * page_size
    cursor = db.investigations.find(query).sort("created_at", -1).skip(skip).limit(page_size)
    items = [serialize_doc(d) for d in await cursor.to_list(length=page_size)]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_investigation(
    body: InvestigationCreate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    claim = await db.claims.find_one({"id": body.claim_record_id})
    if claim is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Associated claim not found.")

    assigned_name = None
    if body.assigned_to_user_id:
        assignee = await db.users.find_one({"id": body.assigned_to_user_id})
        if assignee is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned investigator not found.")
        assigned_name = assignee["full_name"]

    now = utc_iso()
    inv_id = str(uuid.uuid4())
    inv_code = f"INV-{str(claim.get('claim_id', '0000'))}-{inv_id[:4].upper()}"
    inv_doc = {
        "id": inv_id,
        "investigation_code": inv_code,
        "claim_record_id": body.claim_record_id,
        "claim_id": claim.get("claim_id"),
        "claim_amount": claim.get("Claim_Amount"),
        "provider_type": claim.get("Provider_Type"),
        "provider_specialty": claim.get("Provider_Specialty"),
        "model_risk_snapshot": claim.get("latest_prediction"),
        "status": "Open",
        "priority": body.priority,
        "summary": body.summary,
        "assigned_to_user_id": body.assigned_to_user_id,
        "assigned_to_name": assigned_name,
        "notes": [],
        "review_history": [
            {
                "action": "OPENED",
                "actor_id": current_user["id"],
                "actor_name": current_user["full_name"],
                "actor_role": current_user["role"],
                "timestamp": now,
                "details": f"Investigation opened with priority {body.priority}.",
            }
        ],
        "final_decision": None,
        "decision_rationale": None,
        "decided_by_id": None,
        "decided_by_name": None,
        "decided_at": None,
        "created_by": current_user["id"],
        "created_by_name": current_user["full_name"],
        "created_at": now,
        "updated_at": now,
    }
    await db.investigations.insert_one(inv_doc)
    await db.claims.update_one({"id": body.claim_record_id}, {"$set": {"status": "Under Review", "updated_at": now}})

    await log_audit(
        action="CREATE_INVESTIGATION",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="investigation",
        resource_id=inv_id,
        details={"investigation_code": inv_code, "claim_id": claim.get("claim_id")},
    )
    if body.assigned_to_user_id:
        await create_notification(
            title=f"Investigation Assigned: {inv_code}",
            message=f"You have been assigned {body.priority}-priority investigation {inv_code}.",
            category="INVESTIGATION",
            severity="INFO",
            user_id=body.assigned_to_user_id,
            link=f"/investigations/{inv_id}",
        )

    return serialize_doc(inv_doc) or {}


@router.get("/{investigation_id}")
async def get_investigation(
    investigation_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    inv = await db.investigations.find_one({"id": investigation_id})
    if inv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found.")
    claim = await db.claims.find_one({"id": inv["claim_record_id"]})
    out = serialize_doc(inv) or {}
    out["claim"] = serialize_doc(claim)
    return out


@router.put("/{investigation_id}")
async def update_investigation(
    investigation_id: str,
    body: InvestigationUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    inv = await db.investigations.find_one({"id": investigation_id})
    if inv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found.")

    if inv.get("final_decision") is not None and current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A recorded final decision can only be modified by an Administrator.",
        )

    updates = body.model_dump(exclude_none=True)
    if "assigned_to_user_id" in updates:
        assignee = await db.users.find_one({"id": updates["assigned_to_user_id"]})
        if assignee is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned investigator not found.")
        updates["assigned_to_name"] = assignee["full_name"]

    now = utc_iso()
    updates["updated_at"] = now
    history_entry = {
        "action": "UPDATED",
        "actor_id": current_user["id"],
        "actor_name": current_user["full_name"],
        "actor_role": current_user["role"],
        "timestamp": now,
        "details": f"Updated fields: {', '.join(k for k in updates if k != 'updated_at')}",
    }

    await db.investigations.update_one(
        {"id": investigation_id},
        {"$set": updates, "$push": {"review_history": history_entry}},
    )
    updated = await db.investigations.find_one({"id": investigation_id})
    await log_audit(
        action="UPDATE_INVESTIGATION",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="investigation",
        resource_id=investigation_id,
        details=updates,
    )
    return serialize_doc(updated) or {}


@router.post("/{investigation_id}/notes")
async def add_investigation_note(
    investigation_id: str,
    body: InvestigationNoteRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    inv = await db.investigations.find_one({"id": investigation_id})
    if inv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found.")

    now = utc_iso()
    note_entry = {
        "id": str(uuid.uuid4()),
        "note": body.note,
        "author_id": current_user["id"],
        "author_name": current_user["full_name"],
        "author_role": current_user["role"],
        "created_at": now,
    }
    history_entry = {
        "action": "NOTE_ADDED",
        "actor_id": current_user["id"],
        "actor_name": current_user["full_name"],
        "actor_role": current_user["role"],
        "timestamp": now,
        "details": body.note[:140],
    }
    await db.investigations.update_one(
        {"id": investigation_id},
        {"$set": {"updated_at": now}, "$push": {"notes": note_entry, "review_history": history_entry}},
    )
    updated = await db.investigations.find_one({"id": investigation_id})
    return serialize_doc(updated) or {}


@router.post("/{investigation_id}/decision")
async def record_final_decision(
    investigation_id: str,
    body: InvestigationDecisionRequest,
    current_user: dict[str, Any] = Depends(
        require_roles(UserRole.ADMIN.value, UserRole.FRAUD_ANALYST.value, UserRole.AUDITOR.value)
    ),
) -> dict[str, Any]:
    db = _ensure_db()
    inv = await db.investigations.find_one({"id": investigation_id})
    if inv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found.")

    if inv.get("final_decision") is not None and current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Final decision has already been recorded and cannot be overwritten.",
        )

    now = utc_iso()
    history_entry = {
        "action": "FINAL_DECISION_RECORDED",
        "actor_id": current_user["id"],
        "actor_name": current_user["full_name"],
        "actor_role": current_user["role"],
        "timestamp": now,
        "details": f"{body.final_decision}: {body.decision_rationale}",
    }

    await db.investigations.update_one(
        {"id": investigation_id},
        {
            "$set": {
                "status": "Closed",
                "final_decision": body.final_decision,
                "decision_rationale": body.decision_rationale,
                "decided_by_id": current_user["id"],
                "decided_by_name": current_user["full_name"],
                "decided_at": now,
                "updated_at": now,
            },
            "$push": {"review_history": history_entry},
        },
    )

    claim_status_map = {
        "Confirmed Fraud": "Confirmed Fraud",
        "Cleared / Legitimate": "Cleared",
        "Inconclusive": "Flagged",
    }
    await db.claims.update_one(
        {"id": inv["claim_record_id"]},
        {"$set": {"status": claim_status_map[body.final_decision], "updated_at": now}},
    )

    await log_audit(
        action="RECORD_FINAL_DECISION",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="investigation",
        resource_id=investigation_id,
        details={"final_decision": body.final_decision},
    )
    updated = await db.investigations.find_one({"id": investigation_id})
    return serialize_doc(updated) or {}
