"""Operational & ML summary report generation routes."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user
from backend.schemas.investigation import ReportGenerateRequest
from backend.services.audit_service import log_audit
from backend.services.model_service import model_service
from backend.utils.constants import utc_iso

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.get("")
async def list_reports(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()
    docs = await db.reports.find({}).sort("created_at", -1).limit(50).to_list(length=50)
    return {"items": [serialize_doc(d) for d in docs]}


@router.post("/generate", status_code=status.HTTP_201_CREATED)
async def generate_report(
    body: ReportGenerateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = _ensure_db()
    total_claims = await db.claims.count_documents({})
    total_predictions = await db.predictions.count_documents({})
    high_risk = await db.predictions.count_documents({"risk_category": {"$in": ["High", "Critical"]}})
    total_investigations = await db.investigations.count_documents({})
    confirmed_fraud = await db.investigations.count_documents({"final_decision": "Confirmed Fraud"})
    cleared = await db.investigations.count_documents({"final_decision": "Cleared / Legitimate"})

    report_id = str(uuid.uuid4())
    now = utc_iso()
    report_doc = {
        "id": report_id,
        "title": body.title.strip(),
        "report_type": body.report_type,
        "notes": body.notes,
        "generated_by": current_user["id"],
        "generated_by_name": current_user["full_name"],
        "generated_by_email": current_user["email"],
        "created_at": now,
        "snapshot": {
            "total_claims": total_claims,
            "total_predictions": total_predictions,
            "high_risk_predictions": high_risk,
            "total_investigations": total_investigations,
            "confirmed_fraud_cases": confirmed_fraud,
            "cleared_cases": cleared,
            "model_version": model_service.model_version if model_service.loaded else None,
            "selected_algorithm": model_service.selected_algorithm if model_service.loaded else None,
            "model_test_metrics": model_service.evaluation.get("metrics") if model_service.evaluation else None,
            "dataset_notice": "Synthetic healthcare claims dataset (synthetic_health_claims.csv).",
        },
    }
    await db.reports.insert_one(report_doc)
    await log_audit(
        action="GENERATE_REPORT",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="report",
        resource_id=report_id,
        details={"report_type": body.report_type, "title": body.title},
    )
    return serialize_doc(report_doc) or {}


@router.get("/{report_id}")
async def get_report(report_id: str, current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()
    doc = await db.reports.find_one({"id": report_id})
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    return serialize_doc(doc) or {}
