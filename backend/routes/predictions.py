"""Prediction endpoint and prediction history APIs."""

from __future__ import annotations

import math
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user, get_optional_user
from backend.schemas.prediction import PredictionRequest, PredictionResponse
from backend.services.audit_service import create_notification, log_audit
from backend.services.model_service import model_service
from backend.utils.constants import utc_iso

router = APIRouter(tags=["Predictions"])


@router.post("/predict", response_model=PredictionResponse)
async def predict_fraud(
    body: PredictionRequest,
    current_user: dict[str, Any] | None = Depends(get_optional_user),
) -> PredictionResponse:
    """Score a healthcare insurance claim using the loaded joblib ML pipeline."""
    payload = body.model_dump(exclude={"claim_record_id", "claim_id"})
    result = model_service.predict(payload)

    prediction_id = str(uuid.uuid4())
    result["prediction_id"] = prediction_id

    if mongo_manager.connected and mongo_manager.db is not None:
        db = get_db()
        pred_doc = {
            "id": prediction_id,
            "claim_record_id": body.claim_record_id,
            "claim_id": body.claim_id,
            "input_features": payload,
            **result,
            "requested_by": current_user["id"] if current_user else None,
            "requested_by_email": current_user["email"] if current_user else "anonymous",
            "created_at": result["prediction_timestamp"],
        }
        await db.predictions.insert_one(pred_doc)

        if body.claim_record_id:
            await db.claims.update_one(
                {"id": body.claim_record_id},
                {
                    "$set": {
                        "latest_prediction": result,
                        "prediction_status": result["risk_category"],
                        "updated_at": utc_iso(),
                    }
                },
            )

        if current_user is not None:
            await log_audit(
                action="RUN_PREDICTION",
                actor_id=current_user["id"],
                actor_email=current_user["email"],
                actor_role=current_user["role"],
                resource_type="prediction",
                resource_id=prediction_id,
                details={
                    "risk_category": result["risk_category"],
                    "fraud_probability": result["fraud_probability"],
                    "claim_record_id": body.claim_record_id,
                },
            )

        if result["risk_category"] in {"High", "Critical"}:
            await create_notification(
                title=f"{result['risk_category']} Fraud Risk Signal Detected",
                message=(
                    f"Prediction {prediction_id[:8]} scored {result['fraud_probability']*100:.1f}% risk "
                    f"({payload['Provider_Type']} / {payload['Provider_Specialty']}). Human SIU review recommended."
                ),
                category="PREDICTION",
                severity="WARNING" if result["risk_category"] == "High" else "CRITICAL",
                user_id=current_user["id"] if current_user else None,
                link="/predictions/history",
            )

    return PredictionResponse(**result)


@router.get("/api/predictions")
async def list_predictions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    risk_category: str | None = Query(default=None),
    predicted_label: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    db = get_db()
    query: dict[str, Any] = {}
    if risk_category:
        query["risk_category"] = risk_category
    if predicted_label:
        query["predicted_label"] = predicted_label

    total = await db.predictions.count_documents(query)
    skip = (page - 1) * page_size
    cursor = db.predictions.find(query).sort("created_at", -1).skip(skip).limit(page_size)
    docs = [serialize_doc(d) for d in await cursor.to_list(length=page_size)]
    return {
        "items": docs,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
    }
