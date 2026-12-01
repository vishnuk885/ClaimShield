"""Admin-only user management, audit logs, system health, and synthetic sample import."""

from __future__ import annotations

import uuid
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import require_roles
from backend.schemas.auth import AdminCreateUserRequest, AdminUpdateUserRequest
from backend.services.audit_service import log_audit
from backend.services.model_service import model_service
from backend.utils.config import PROJECT_ROOT
from backend.utils.constants import UserRole, utc_iso
from backend.utils.security import hash_password, validate_password_strength
from ml_core.features import RAW_INPUT_COLUMNS

router = APIRouter(prefix="/api/admin", tags=["Administration"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.get("/users")
async def list_users(
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value)),
) -> dict[str, Any]:
    db = _ensure_db()
    docs = await db.users.find({}, {"password_hash": 0}).sort("created_at", -1).to_list(length=200)
    return {"items": [serialize_doc(d) for d in docs]}


@router.post("/users", status_code=status.HTTP_201_CREATED)
async def create_user(
    body: AdminCreateUserRequest,
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value)),
) -> dict[str, Any]:
    db = _ensure_db()
    strong, msg = validate_password_strength(body.password)
    if not strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    email = body.email.strip().lower()
    now = utc_iso()
    user_doc = {
        "id": str(uuid.uuid4()),
        "full_name": body.full_name.strip(),
        "email": email,
        "password_hash": hash_password(body.password),
        "role": body.role.value,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    try:
        await db.users.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    await log_audit(
        action="ADMIN_CREATE_USER",
        actor_id=admin_user["id"],
        actor_email=admin_user["email"],
        actor_role=admin_user["role"],
        resource_type="user",
        resource_id=user_doc["id"],
        details={"assigned_role": body.role.value, "target_email": email},
    )
    clean = serialize_doc(user_doc) or {}
    clean.pop("password_hash", None)
    return clean


@router.patch("/users/{user_id}")
async def update_user(
    user_id: str,
    body: AdminUpdateUserRequest,
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value)),
) -> dict[str, Any]:
    db = _ensure_db()
    existing = await db.users.find_one({"id": user_id})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    updates: dict[str, Any] = {}
    if body.full_name is not None:
        updates["full_name"] = body.full_name.strip()
    if body.role is not None:
        updates["role"] = body.role.value
    if body.is_active is not None:
        if user_id == admin_user["id"] and body.is_active is False:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot deactivate your own admin account.")
        updates["is_active"] = body.is_active

    if updates:
        updates["updated_at"] = utc_iso()
        await db.users.update_one({"id": user_id}, {"$set": updates})
        await log_audit(
            action="ADMIN_UPDATE_USER",
            actor_id=admin_user["id"],
            actor_email=admin_user["email"],
            actor_role=admin_user["role"],
            resource_type="user",
            resource_id=user_id,
            details=updates,
        )

    updated = await db.users.find_one({"id": user_id}, {"password_hash": 0})
    return serialize_doc(updated) or {}


@router.get("/audit-logs")
async def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    action: str | None = Query(default=None),
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value, UserRole.AUDITOR.value)),
) -> dict[str, Any]:
    db = _ensure_db()
    query: dict[str, Any] = {}
    if action:
        query["action"] = action
    docs = await db.audit_logs.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)
    return {"items": [serialize_doc(d) for d in docs]}


@router.get("/system-status")
async def admin_system_status(
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value)),
) -> dict[str, Any]:
    db = _ensure_db()
    db_ok, db_err = await mongo_manager.ping()
    counts = {
        "users": await db.users.count_documents({}),
        "claims": await db.claims.count_documents({}),
        "predictions": await db.predictions.count_documents({}),
        "investigations": await db.investigations.count_documents({}),
        "reports": await db.reports.count_documents({}),
        "audit_logs": await db.audit_logs.count_documents({}),
    }
    return {
        "database_connected": db_ok,
        "database_error": db_err,
        "model_loaded": model_service.loaded,
        "model_version": model_service.model_version,
        "model_algorithm": model_service.selected_algorithm,
        "model_loaded_at": model_service.loaded_at,
        "collections": counts,
    }


@router.post("/import-synthetic-sample")
async def import_synthetic_sample(
    count: int = Query(default=25, ge=5, le=100),
    admin_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value)),
) -> dict[str, Any]:
    """Import N sample rows from synthetic_health_claims.csv and score them with the real joblib model."""
    db = _ensure_db()
    csv_path = PROJECT_ROOT / "dataset" / "synthetic_health_claims.csv"
    if not csv_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset CSV not found.")
    if not model_service.loaded:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Model pipeline not loaded.")

    df = pd.read_csv(csv_path).drop_duplicates(subset=["Claim_ID"]).head(count)
    inserted = 0
    now = utc_iso()

    for _, row in df.iterrows():
        cid = int(row["Claim_ID"])
        if await db.claims.find_one({"claim_id": cid}) is not None:
            continue
        raw_features = {}
        for col in RAW_INPUT_COLUMNS:
            val = row[col]
            if col == "Procedure_Code":
                raw_features[col] = str(val).strip()
            elif col == "Claim_Submitted_Late":
                raw_features[col] = bool(val)
            elif hasattr(val, "item"):
                raw_features[col] = val.item()
            else:
                raw_features[col] = val

        pred = model_service.predict(raw_features)
        pred_id = str(uuid.uuid4())
        pred["prediction_id"] = pred_id
        record_id = str(uuid.uuid4())

        await db.predictions.insert_one(
            {
                "id": pred_id,
                "claim_record_id": record_id,
                "claim_id": cid,
                "input_features": raw_features,
                **pred,
                "requested_by": admin_user["id"],
                "requested_by_email": admin_user["email"],
                "created_at": pred["prediction_timestamp"],
            }
        )
        await db.claims.insert_one(
            {
                "id": record_id,
                "claim_id": cid,
                "patient_id": int(row["Patient_ID"]),
                "policy_number": str(row["Policy_Number"]),
                "hospital_id": int(row["Hospital_ID"]),
                **raw_features,
                "status": "Flagged" if pred["risk_category"] in {"High", "Critical"} else "Pending",
                "notes": "Imported from synthetic_health_claims.csv and scored by ML pipeline.",
                "prediction_status": pred["risk_category"],
                "latest_prediction": pred,
                "source": "synthetic_dataset_import",
                "created_by": admin_user["id"],
                "created_by_email": admin_user["email"],
                "created_at": now,
                "updated_at": now,
            }
        )
        inserted += 1

    await log_audit(
        action="ADMIN_IMPORT_SYNTHETIC_SAMPLE",
        actor_id=admin_user["id"],
        actor_email=admin_user["email"],
        actor_role=admin_user["role"],
        resource_type="claim",
        details={"imported_count": inserted},
    )
    return {"imported": inserted, "message": f"Imported and ML-scored {inserted} synthetic claims."}
