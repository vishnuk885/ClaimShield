"""Pydantic schemas for healthcare claim input and prediction responses."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, field_validator


class ClaimFeaturesInput(BaseModel):
    """Exact 25 raw input features required by the trained ClaimShield pipeline."""

    Claim_Date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    Service_Date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    Policy_Expiration_Date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")

    Claim_Amount: float = Field(..., gt=0, le=50_000_000)
    Patient_Age: int = Field(..., ge=0, le=120)
    Number_of_Procedures: int = Field(..., ge=1, le=100)
    Length_of_Stay_Days: int = Field(..., ge=0, le=365)
    Deductible_Amount: float = Field(..., ge=0, le=1_000_000)
    CoPay_Amount: float = Field(..., ge=0, le=500_000)
    Number_of_Previous_Claims_Patient: int = Field(..., ge=0, le=500)
    Number_of_Previous_Claims_Provider: int = Field(..., ge=0, le=5000)
    Provider_Patient_Distance_Miles: float = Field(..., ge=0, le=25_000)

    Patient_Gender: str = Field(..., min_length=1, max_length=32)
    Patient_City: str = Field(..., min_length=1, max_length=80)
    Patient_State: str = Field(..., min_length=2, max_length=20)
    Provider_Type: str = Field(..., min_length=1, max_length=80)
    Provider_Specialty: str = Field(..., min_length=1, max_length=80)
    Provider_City: str = Field(..., min_length=1, max_length=80)
    Provider_State: str = Field(..., min_length=2, max_length=20)
    Diagnosis_Code: str = Field(..., min_length=1, max_length=32)
    Procedure_Code: str = Field(..., min_length=1, max_length=32)
    Admission_Type: str = Field(..., min_length=1, max_length=64)
    Discharge_Type: str = Field(..., min_length=1, max_length=80)
    Service_Type: str = Field(..., min_length=1, max_length=64)
    Claim_Submitted_Late: bool = False

    @field_validator("Procedure_Code", mode="before")
    @classmethod
    def coerce_procedure_code(cls, v: Any) -> str:
        return str(v).strip()

    @field_validator("Claim_Date")
    @classmethod
    def validate_claim_after_service(cls, v: str, info: Any) -> str:
        return v


class PredictionRequest(ClaimFeaturesInput):
    claim_record_id: str | None = None
    claim_id: int | None = None


class ExplanationFactor(BaseModel):
    feature: str
    value: str
    impact: str
    direction: str


class PredictionResponse(BaseModel):
    prediction_id: str | None = None
    prediction: int
    predicted_label: str
    fraud_probability: float
    non_fraud_probability: float
    risk_category: str
    model_version: str
    selected_algorithm: str
    prediction_timestamp: str
    explanation: list[ExplanationFactor]
    recommended_action: str
    disclaimer: str
    dataset_notice: str
