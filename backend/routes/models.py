"""Model performance, comparison, explainability, and evaluation artifact endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from backend.middleware.auth import get_current_user
from backend.services.model_service import model_service

router = APIRouter(prefix="/api/models", tags=["Model Evaluation"])


@router.get("/current")
async def get_current_model(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if not model_service.loaded or not model_service.metadata:
        return {"available": False, "message": model_service.load_error or "Model metadata not generated yet."}
    return {"available": True, **model_service.metadata}


@router.get("/versions")
async def get_model_versions(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if not model_service.metadata:
        return {"available": False, "versions": []}
    candidates = model_service.comparison.get("baseline_and_candidates", [])
    return {
        "available": True,
        "active_version": model_service.model_version,
        "versions": [
            {
                "model_version": model_service.model_version,
                "selected_algorithm": model_service.selected_algorithm,
                "training_date": model_service.metadata.get("training_date"),
                "dataset_name": model_service.metadata.get("dataset_name"),
                "dataset_is_synthetic": model_service.metadata.get("dataset_is_synthetic", True),
                "test_metrics": model_service.metadata.get("test_metrics"),
                "candidate_count": len(candidates),
            }
        ],
    }


@router.get("/metrics")
async def get_model_metrics(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if not model_service.evaluation:
        return {"available": False, "metrics": None}
    return {
        "available": True,
        "model_version": model_service.model_version,
        "selected_algorithm": model_service.selected_algorithm,
        "test_metrics": model_service.evaluation.get("metrics"),
        "validation_metrics": model_service.evaluation.get("validation_metrics"),
        "evaluated_at": model_service.evaluation.get("evaluated_at"),
    }


@router.get("/comparison")
async def get_model_comparison(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if not model_service.comparison:
        return {"available": False, "models": []}
    return {
        "available": True,
        "model_version": model_service.model_version,
        "evaluation_split": model_service.comparison.get("evaluation_split", "validation"),
        "models": model_service.comparison.get("baseline_and_candidates", []),
        "test_finalist": model_service.comparison.get("test_finalist"),
    }


@router.get("/confusion-matrix")
async def get_confusion_matrix(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    cm = model_service.evaluation.get("confusion_matrix")
    if not cm:
        return {"available": False, "confusion_matrix": None}
    return {"available": True, "model_version": model_service.model_version, **cm}


@router.get("/roc-curve")
async def get_roc_curve(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    roc = model_service.evaluation.get("roc_curve")
    if not roc:
        return {"available": False, "points": []}
    return {"available": True, "model_version": model_service.model_version, **roc}


@router.get("/precision-recall-curve")
async def get_pr_curve(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    pr = model_service.evaluation.get("precision_recall_curve")
    if not pr:
        return {"available": False, "points": []}
    return {"available": True, "model_version": model_service.model_version, **pr}


@router.get("/feature-importance")
async def get_feature_importance(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    fi = model_service.evaluation.get("feature_importance")
    if not fi:
        return {"available": False, "feature_importance": None}
    return {"available": True, "model_version": model_service.model_version, **fi}


@router.get("/cross-validation")
async def get_cross_validation(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    cv = model_service.evaluation.get("cross_validation")
    if not cv:
        return {"available": False, "cross_validation": {}}
    return {"available": True, "model_version": model_service.model_version, "cross_validation": cv}


@router.get("/error-analysis")
async def get_error_analysis(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    ea = model_service.evaluation.get("error_analysis")
    div = model_service.evaluation.get("model_diversity")
    if not ea:
        return {"available": False, "error_analysis": None}
    return {
        "available": True,
        "model_version": model_service.model_version,
        "error_analysis": ea,
        "model_diversity": div,
    }
