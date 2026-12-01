"""Analytics endpoints computed exclusively from MongoDB Atlas operational collections."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


async def _run_agg(collection: Any, pipeline: list[dict[str, Any]], limit: int) -> list[dict[str, Any]]:
    cursor = await collection.aggregate(pipeline)
    return await cursor.to_list(length=limit)


@router.get("/overview")
async def analytics_overview(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()

    total_claims = await db.claims.count_documents({})
    pending_claims = await db.claims.count_documents({"status": {"$in": ["Pending", "Under Review", "Flagged"]}})
    total_predictions = await db.predictions.count_documents({})
    high_risk_predictions = await db.predictions.count_documents({"risk_category": {"$in": ["High", "Critical"]}})
    total_investigations = await db.investigations.count_documents({})
    open_investigations = await db.investigations.count_documents({"status": {"$ne": "Closed"}})
    confirmed_fraud_cases = await db.investigations.count_documents({"final_decision": "Confirmed Fraud"})
    cleared_cases = await db.investigations.count_documents({"final_decision": "Cleared / Legitimate"})

    # Risk distribution from actual predictions
    risk_agg = await _run_agg(
        db.predictions,
        [{"$group": {"_id": "$risk_category", "count": {"$sum": 1}}}],
        10,
    )
    risk_map = {r["_id"]: r["count"] for r in risk_agg if r.get("_id")}
    risk_distribution = [
        {"risk_category": tier, "count": int(risk_map.get(tier, 0))}
        for tier in ["Low", "Medium", "High", "Critical"]
    ]

    # Monthly claim trends from actual stored claims
    trend_agg = await _run_agg(
        db.claims,
        [
            {"$match": {"Claim_Date": {"$type": "string"}}},
            {
                "$group": {
                    "_id": {"$substrCP": ["$Claim_Date", 0, 7]},
                    "total_claims": {"$sum": 1},
                    "total_amount": {"$sum": "$Claim_Amount"},
                    "high_risk": {
                        "$sum": {
                            "$cond": [{"$in": ["$prediction_status", ["High", "Critical"]]}, 1, 0]
                        }
                    },
                }
            },
            {"$sort": {"_id": 1}},
            {"$limit": 24},
        ],
        24,
    )
    claim_trends = [
        {
            "month": item["_id"],
            "total_claims": item["total_claims"],
            "high_risk_claims": item["high_risk"],
            "total_amount": round(float(item["total_amount"]), 2),
        }
        for item in trend_agg
    ]

    recent_claims = [
        serialize_doc(d)
        for d in await db.claims.find({}).sort("created_at", -1).limit(5).to_list(length=5)
    ]
    recent_predictions = [
        serialize_doc(d)
        for d in await db.predictions.find({}).sort("created_at", -1).limit(5).to_list(length=5)
    ]
    recent_activity = [
        serialize_doc(d)
        for d in await db.audit_logs.find({}).sort("created_at", -1).limit(8).to_list(length=8)
    ]

    return {
        "kpis": {
            "total_claims": total_claims,
            "pending_claims": pending_claims,
            "total_predictions": total_predictions,
            "high_risk_predictions": high_risk_predictions,
            "total_investigations": total_investigations,
            "open_investigations": open_investigations,
            "confirmed_fraud_cases": confirmed_fraud_cases,
            "cleared_cases": cleared_cases,
        },
        "risk_distribution": risk_distribution,
        "claim_trends": claim_trends,
        "recent_claims": recent_claims,
        "recent_predictions": recent_predictions,
        "recent_activity": recent_activity,
    }


@router.get("/claims")
async def analytics_claims(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()
    by_status = await _run_agg(
        db.claims,
        [{"$group": {"_id": "$status", "count": {"$sum": 1}, "total_amount": {"$sum": "$Claim_Amount"}}}],
        20,
    )
    by_service = await _run_agg(
        db.claims,
        [{"$group": {"_id": "$Service_Type", "count": {"$sum": 1}, "avg_amount": {"$avg": "$Claim_Amount"}}}],
        20,
    )
    by_admission = await _run_agg(
        db.claims,
        [{"$group": {"_id": "$Admission_Type", "count": {"$sum": 1}, "avg_amount": {"$avg": "$Claim_Amount"}}}],
        20,
    )

    return {
        "by_status": [
            {"status": r["_id"] or "Unknown", "count": r["count"], "total_amount": round(float(r["total_amount"]), 2)}
            for r in by_status
        ],
        "by_service_type": [
            {"service_type": r["_id"] or "Unknown", "count": r["count"], "avg_amount": round(float(r["avg_amount"]), 2)}
            for r in by_service
        ],
        "by_admission_type": [
            {"admission_type": r["_id"] or "Unknown", "count": r["count"], "avg_amount": round(float(r["avg_amount"]), 2)}
            for r in by_admission
        ],
    }


@router.get("/fraud")
async def analytics_fraud(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()
    by_diagnosis = await _run_agg(
        db.claims,
        [
            {
                "$group": {
                    "_id": "$Diagnosis_Code",
                    "total": {"$sum": 1},
                    "high_risk": {"$sum": {"$cond": [{"$in": ["$prediction_status", ["High", "Critical"]]}, 1, 0]}},
                    "avg_prob": {"$avg": "$latest_prediction.fraud_probability"},
                }
            },
            {"$sort": {"high_risk": -1, "total": -1}},
            {"$limit": 12},
        ],
        12,
    )

    by_procedure = await _run_agg(
        db.claims,
        [
            {
                "$group": {
                    "_id": "$Procedure_Code",
                    "total": {"$sum": 1},
                    "high_risk": {"$sum": {"$cond": [{"$in": ["$prediction_status", ["High", "Critical"]]}, 1, 0]}},
                    "avg_prob": {"$avg": "$latest_prediction.fraud_probability"},
                }
            },
            {"$sort": {"high_risk": -1, "total": -1}},
            {"$limit": 12},
        ],
        12,
    )

    return {
        "by_diagnosis": [
            {
                "diagnosis_code": r["_id"] or "Unknown",
                "total": r["total"],
                "high_risk": r["high_risk"],
                "avg_fraud_probability": round(float(r["avg_prob"] or 0.0), 4),
            }
            for r in by_diagnosis
        ],
        "by_procedure": [
            {
                "procedure_code": str(r["_id"] or "Unknown"),
                "total": r["total"],
                "high_risk": r["high_risk"],
                "avg_fraud_probability": round(float(r["avg_prob"] or 0.0), 4),
            }
            for r in by_procedure
        ],
    }


@router.get("/providers")
async def analytics_providers(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = _ensure_db()
    by_provider_type = await _run_agg(
        db.claims,
        [
            {
                "$group": {
                    "_id": "$Provider_Type",
                    "total_claims": {"$sum": 1},
                    "avg_claim_amount": {"$avg": "$Claim_Amount"},
                    "high_risk_count": {
                        "$sum": {"$cond": [{"$in": ["$prediction_status", ["High", "Critical"]]}, 1, 0]}
                    },
                    "avg_fraud_probability": {"$avg": "$latest_prediction.fraud_probability"},
                }
            },
            {"$sort": {"high_risk_count": -1, "total_claims": -1}},
        ],
        30,
    )

    by_specialty = await _run_agg(
        db.claims,
        [
            {
                "$group": {
                    "_id": "$Provider_Specialty",
                    "total_claims": {"$sum": 1},
                    "avg_claim_amount": {"$avg": "$Claim_Amount"},
                    "high_risk_count": {
                        "$sum": {"$cond": [{"$in": ["$prediction_status", ["High", "Critical"]]}, 1, 0]}
                    },
                    "avg_fraud_probability": {"$avg": "$latest_prediction.fraud_probability"},
                }
            },
            {"$sort": {"high_risk_count": -1, "total_claims": -1}},
        ],
        30,
    )

    return {
        "by_provider_type": [
            {
                "provider_type": r["_id"] or "Unknown",
                "total_claims": r["total_claims"],
                "avg_claim_amount": round(float(r["avg_claim_amount"] or 0.0), 2),
                "high_risk_count": r["high_risk_count"],
                "avg_fraud_probability": round(float(r["avg_fraud_probability"] or 0.0), 4),
            }
            for r in by_provider_type
        ],
        "by_specialty": [
            {
                "provider_specialty": r["_id"] or "Unknown",
                "total_claims": r["total_claims"],
                "avg_claim_amount": round(float(r["avg_claim_amount"] or 0.0), 2),
                "high_risk_count": r["high_risk_count"],
                "avg_fraud_probability": round(float(r["avg_fraud_probability"] or 0.0), 4),
            }
            for r in by_specialty
        ],
    }
