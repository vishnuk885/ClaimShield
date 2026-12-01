"""Singleton ML model service loading the fitted joblib pipeline once at startup."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import HTTPException, status

from backend.utils.config import get_settings
from backend.utils.constants import utc_iso
from ml_core.features import MODEL_CAT_FEATURES, MODEL_NUM_FEATURES, RAW_INPUT_COLUMNS

logger = logging.getLogger("claimshield.model")


def classify_risk_tier(prob: float) -> str:
    if prob >= 0.80:
        return "Critical"
    if prob >= 0.55:
        return "High"
    if prob >= 0.30:
        return "Medium"
    return "Low"


def recommended_action_for_tier(tier: str) -> str:
    if tier == "Critical":
        return "Prioritize immediate Special Investigations Unit (SIU) manual audit and request supporting clinical/billing documentation before adjudication."
    if tier == "High":
        return "Queue for Fraud Analyst secondary review and verify provider specialty, CPT procedure codes, and geographic billing consistency."
    if tier == "Medium":
        return "Flag for targeted claims-officer verification of procedure count, out-of-pocket ratios, and submission timing."
    return "Proceed with standard automated adjudication checks; no elevated fraud risk signal detected."


class ModelService:
    def __init__(self) -> None:
        self.pipeline: Any = None
        self.metadata: dict[str, Any] = {}
        self.evaluation: dict[str, Any] = {}
        self.comparison: dict[str, Any] = {}
        self.loaded: bool = False
        self.load_error: str | None = None
        self.loaded_at: str | None = None
        self.pipeline_path: Path | None = None

    def load(self) -> None:
        settings = get_settings()
        self.pipeline_path = settings.resolve_path(settings.MODEL_JOBLIB_PATH)
        meta_path = settings.resolve_path(settings.MODEL_METADATA_PATH)
        eval_path = settings.resolve_path(settings.MODEL_EVALUATION_PATH)
        comp_path = settings.resolve_path(settings.MODEL_COMPARISON_PATH)

        if not self.pipeline_path.exists():
            self.loaded = False
            self.pipeline = None
            self.load_error = f"Model artifact not found at {self.pipeline_path}"
            logger.warning(self.load_error)
            return

        try:
            self.pipeline = joblib.load(self.pipeline_path)
            self.loaded = True
            self.load_error = None
            self.loaded_at = utc_iso()

            if meta_path.exists():
                self.metadata = json.loads(meta_path.read_text(encoding="utf-8"))
            if eval_path.exists():
                self.evaluation = json.loads(eval_path.read_text(encoding="utf-8"))
            if comp_path.exists():
                self.comparison = json.loads(comp_path.read_text(encoding="utf-8"))

            logger.info(
                "Loaded model pipeline from %s (version=%s)",
                self.pipeline_path,
                self.model_version,
            )
        except Exception as exc:
            self.loaded = False
            self.pipeline = None
            self.load_error = f"Failed to load model artifact: {exc}"
            logger.error(self.load_error)

    @property
    def model_version(self) -> str:
        return str(self.metadata.get("model_version", "unavailable"))

    @property
    def selected_algorithm(self) -> str:
        return str(self.metadata.get("selected_algorithm", "unknown"))

    def _explain_prediction(self, df_row: pd.DataFrame, base_prob: float) -> list[dict[str, str]]:
        """Compute local feature sensitivity by measuring how key input fields shift the loaded pipeline's probability."""
        factors: list[dict[str, str]] = []
        row = df_row.iloc[0]

        # Extract global top features from saved evaluation if available, plus key raw domain fields
        candidate_cols = [
            "Provider_Type",
            "Provider_Specialty",
            "Service_Type",
            "Admission_Type",
            "Number_of_Procedures",
            "Provider_Patient_Distance_Miles",
            "Procedure_Code",
            "Diagnosis_Code",
            "Length_of_Stay_Days",
            "Claim_Amount",
            "Claim_Submitted_Late",
        ]
        # Reference baseline values (median/mode style neutral reference) to measure marginal direction
        neutral_defaults: dict[str, Any] = {
            "Provider_Type": "Hospital",
            "Provider_Specialty": "General Practice",
            "Service_Type": "Inpatient",
            "Admission_Type": "Emergency",
            "Number_of_Procedures": 2,
            "Provider_Patient_Distance_Miles": 250.0,
            "Procedure_Code": "93010",
            "Diagnosis_Code": "I10",
            "Length_of_Stay_Days": 5,
            "Claim_Amount": 500000.0,
            "Claim_Submitted_Late": False,
        }

        perturbed_rows = []
        valid_cols = []
        for col in candidate_cols:
            if col in df_row.columns and str(row[col]) != str(neutral_defaults[col]):
                copy_df = df_row.copy()
                copy_df.at[copy_df.index[0], col] = neutral_defaults[col]
                perturbed_rows.append(copy_df)
                valid_cols.append(col)

        if perturbed_rows:
            batch_df = pd.concat(perturbed_rows, ignore_index=True)
            alt_probs = self.pipeline.predict_proba(batch_df)[:, 1]
            deltas = []
            for col, alt_p in zip(valid_cols, alt_probs):
                delta = float(base_prob - alt_p)
                deltas.append((col, delta, row[col]))
            deltas.sort(key=lambda x: abs(x[1]), reverse=True)
            for col, delta, val in deltas[:6]:
                direction = "increases_risk" if delta > 0.005 else ("decreases_risk" if delta < -0.005 else "neutral")
                sign = "+" if delta >= 0 else ""
                factors.append(
                    {
                        "feature": col,
                        "value": str(val),
                        "impact": f"{sign}{delta * 100:.1f}% risk shift vs reference",
                        "direction": direction,
                    }
                )

        if not factors:
            # Fallback to metadata top features present in the claim
            for item in self.evaluation.get("feature_importance", {}).get("permutation_top_features", [])[:5]:
                col = item["feature"]
                if col in df_row.columns:
                    factors.append(
                        {
                            "feature": col,
                            "value": str(row[col]),
                            "impact": f"Global permutation importance {item['importance_mean']:.4f}",
                            "direction": "neutral",
                        }
                    )
        return factors

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        if not self.loaded or self.pipeline is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=self.load_error or "Fraud detection model pipeline is not loaded.",
            )

        missing = [c for c in RAW_INPUT_COLUMNS if c not in payload]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Missing required model input features: {', '.join(missing)}",
            )

        try:
            ordered = {col: payload[col] for col in RAW_INPUT_COLUMNS}
            df_input = pd.DataFrame([ordered])
            pred_int = int(self.pipeline.predict(df_input)[0])
            if hasattr(self.pipeline, "predict_proba"):
                probs = self.pipeline.predict_proba(df_input)[0]
                non_fraud_prob = float(probs[0])
                fraud_prob = float(probs[1])
            else:
                fraud_prob = float(pred_int)
                non_fraud_prob = 1.0 - fraud_prob

            risk_tier = classify_risk_tier(fraud_prob)
            explanation = self._explain_prediction(df_input, fraud_prob)
            return {
                "prediction": pred_int,
                "predicted_label": "Fraud Risk Flagged" if pred_int == 1 else "Low Fraud Risk",
                "fraud_probability": round(fraud_prob, 6),
                "non_fraud_probability": round(non_fraud_prob, 6),
                "risk_category": risk_tier,
                "model_version": self.model_version,
                "selected_algorithm": self.selected_algorithm,
                "prediction_timestamp": utc_iso(),
                "explanation": explanation,
                "recommended_action": recommended_action_for_tier(risk_tier),
                "disclaimer": (
                    "This prediction is an algorithmic risk signal generated by the trained ClaimShield ML pipeline, "
                    "not proof of fraud. Never reject a claim solely on model output; human investigation is required."
                ),
                "dataset_notice": (
                    "Trained on synthetic_health_claims.csv (synthetic Kaggle healthcare claims data); "
                    "metrics do not represent validated performance on real-world payer claims."
                ),
            }
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Prediction inference error")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Prediction inference failed: {exc}",
            )


model_service = ModelService()
