"""Claims CRUD routes backed by MongoDB Atlas and integrated ML scoring."""

from __future__ import annotations

import math
import random
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user, require_roles
from backend.schemas.claim import ClaimCreate, ClaimListResponse, ClaimUpdate
from backend.services.audit_service import create_notification, log_audit
from backend.services.model_service import model_service
from backend.utils.constants import UserRole, utc_iso
from ml_core.features import RAW_INPUT_COLUMNS

router = APIRouter(prefix="/api/claims", tags=["Claims"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.get("", response_model=ClaimListResponse)
async def list_claims(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    search: str | None = Query(default=None),
    claim_status: str | None = Query(default=None, alias="status"),
    risk_category: str | None = Query(default=None),
    provider_type: str | None = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc", pattern=r"^(asc|desc)$"),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ClaimListResponse:
    db = _ensure_db()
    query: dict[str, Any] = {}
    if claim_status:
        query["status"] = claim_status
    if risk_category:
        query["prediction_status"] = risk_category
    if provider_type:
        query["Provider_Type"] = provider_type
    if search:
        s = search.strip()
        or_clauses: list[dict[str, Any]] = [
            {"policy_number": {"$regex": s, "$options": "i"}},
            {"Diagnosis_Code": {"$regex": s, "$options": "i"}},
            {"Procedure_Code": {"$regex": s, "$options": "i"}},
            {"Provider_Specialty": {"$regex": s, "$options": "i"}},
            {"Provider_Type": {"$regex": s, "$options": "i"}},
            {"Patient_City": {"$regex": s, "$options": "i"}},
        ]
        if s.isdigit():
            or_clauses.append({"claim_id": int(s)})
        query["$or"] = or_clauses

    allowed_sort = {
        "created_at": "created_at",
        "Claim_Amount": "Claim_Amount",
        "Claim_Date": "Claim_Date",
        "claim_id": "claim_id",
        "fraud_probability": "latest_prediction.fraud_probability",
    }
    sort_field = allowed_sort.get(sort_by, "created_at")
    direction = 1 if sort_order == "asc" else -1

    total = await db.claims.count_documents(query)
    skip = (page - 1) * page_size
    cursor = db.claims.find(query).sort(sort_field, direction).skip(skip).limit(page_size)
    items = [serialize_doc(d) for d in await cursor.to_list(length=page_size)]
    return ClaimListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_claim(
    body: ClaimCreate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    now = utc_iso()
    record_id = str(uuid.uuid4())
    claim_num = body.claim_id or random.randint(100_000, 9_999_999)
    patient_num = body.patient_id or random.randint(10_000_000, 99_999_999)
    policy_num = body.policy_number or f"XAI{random.randint(100000000, 999999999)}"
    hospital_num = body.hospital_id or random.randint(1, 1000)

    raw_features = {col: getattr(body, col) for col in RAW_INPUT_COLUMNS}

    prediction_result = None
    prediction_status = "Not Scored"
    if body.run_prediction and model_service.loaded:
        prediction_result = model_service.predict(raw_features)
        pred_id = str(uuid.uuid4())
        prediction_result["prediction_id"] = pred_id
        prediction_status = prediction_result["risk_category"]
        await db.predictions.insert_one(
            {
                "id": pred_id,
                "claim_record_id": record_id,
                "claim_id": claim_num,
                "input_features": raw_features,
                **prediction_result,
                "requested_by": current_user["id"],
                "requested_by_email": current_user["email"],
                "created_at": prediction_result["prediction_timestamp"],
            }
        )

    claim_doc = {
        "id": record_id,
        "claim_id": claim_num,
        "patient_id": patient_num,
        "policy_number": policy_num,
        "hospital_id": hospital_num,
        **raw_features,
        "status": body.status,
        "notes": body.notes,
        "prediction_status": prediction_status,
        "latest_prediction": prediction_result,
        "source": "application_submission",
        "created_by": current_user["id"],
        "created_by_email": current_user["email"],
        "created_at": now,
        "updated_at": now,
    }

    try:
        await db.claims.insert_one(claim_doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A claim with Claim ID {claim_num} already exists.",
        )

    await log_audit(
        action="CREATE_CLAIM",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="claim",
        resource_id=record_id,
        details={"claim_id": claim_num, "prediction_status": prediction_status},
    )

    if prediction_status in {"High", "Critical"}:
        await create_notification(
            title=f"New Claim #{claim_num} Flagged ({prediction_status} Risk)",
            message=f"Claim #{claim_num} scored {prediction_result['fraud_probability']*100:.1f}% risk and awaits review.",
            category="CLAIM",
            severity="WARNING" if prediction_status == "High" else "CRITICAL",
            link=f"/claims/{record_id}",
        )

    return serialize_doc(claim_doc) or {}


@router.get("/{claim_record_id}")
async def get_claim(
    claim_record_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    doc = await db.claims.find_one({"id": claim_record_id})
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found.")

    preds = await db.predictions.find({"claim_record_id": claim_record_id}).sort("created_at", -1).to_list(length=20)
    invs = await db.investigations.find({"claim_record_id": claim_record_id}).sort("created_at", -1).to_list(length=20)

    out = serialize_doc(doc) or {}
    out["prediction_history"] = [serialize_doc(p) for p in preds]
    out["investigations"] = [serialize_doc(i) for i in invs]
    return out


@router.put("/{claim_record_id}")
async def update_claim(
    claim_record_id: str,
    body: ClaimUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    existing = await db.claims.find_one({"id": claim_record_id})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found.")

    updates = body.model_dump(exclude_none=True, exclude={"run_prediction"})
    if not updates:
        return serialize_doc(existing) or {}

    merged = {**existing, **updates}
    updates["updated_at"] = utc_iso()

    if body.run_prediction and model_service.loaded:
        raw_features = {col: merged[col] for col in RAW_INPUT_COLUMNS if col in merged}
        if len(raw_features) == len(RAW_INPUT_COLUMNS):
            pred = model_service.predict(raw_features)
            pred_id = str(uuid.uuid4())
            pred["prediction_id"] = pred_id
            updates["latest_prediction"] = pred
            updates["prediction_status"] = pred["risk_category"]
            await db.predictions.insert_one(
                {
                    "id": pred_id,
                    "claim_record_id": claim_record_id,
                    "claim_id": existing.get("claim_id"),
                    "input_features": raw_features,
                    **pred,
                    "requested_by": current_user["id"],
                    "requested_by_email": current_user["email"],
                    "created_at": pred["prediction_timestamp"],
                }
            )

    await db.claims.update_one({"id": claim_record_id}, {"$set": updates})
    updated = await db.claims.find_one({"id": claim_record_id})

    await log_audit(
        action="UPDATE_CLAIM",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="claim",
        resource_id=claim_record_id,
        details={"updated_fields": list(updates.keys())},
    )
    return serialize_doc(updated) or {}


@router.delete("/{claim_record_id}")
async def delete_claim(
    claim_record_id: str,
    current_user: dict[str, Any] = Depends(require_roles(UserRole.ADMIN.value, UserRole.CLAIMS_OFFICER.value, UserRole.FRAUD_ANALYST.value)),
) -> dict[str, str]:
    db = _ensure_db()
    existing = await db.claims.find_one({"id": claim_record_id})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found.")

    await db.claims.delete_one({"id": claim_record_id})
    await log_audit(
        action="DELETE_CLAIM",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="claim",
        resource_id=claim_record_id,
        details={"claim_id": existing.get("claim_id")},
    )
    return {"message": "Claim deleted successfully."}
