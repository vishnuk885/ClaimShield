"""Pydantic schemas for Claims CRUD endpoints."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field

from backend.schemas.prediction import ClaimFeaturesInput


class ClaimCreate(ClaimFeaturesInput):
    claim_id: int | None = Field(default=None, ge=1)
    patient_id: int | None = Field(default=None, ge=1)
    policy_number: str | None = Field(default=None, min_length=3, max_length=40)
    hospital_id: int | None = Field(default=None, ge=1)
    status: str = Field(default="Pending")
    notes: str | None = Field(default=None, max_length=2000)
    run_prediction: bool = True


class ClaimUpdate(BaseModel):
    Claim_Date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    Service_Date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    Policy_Expiration_Date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    Claim_Amount: float | None = Field(default=None, gt=0, le=50_000_000)
    Patient_Age: int | None = Field(default=None, ge=0, le=120)
    Number_of_Procedures: int | None = Field(default=None, ge=1, le=100)
    Length_of_Stay_Days: int | None = Field(default=None, ge=0, le=365)
    Deductible_Amount: float | None = Field(default=None, ge=0, le=1_000_000)
    CoPay_Amount: float | None = Field(default=None, ge=0, le=500_000)
    Number_of_Previous_Claims_Patient: int | None = Field(default=None, ge=0, le=500)
    Number_of_Previous_Claims_Provider: int | None = Field(default=None, ge=0, le=5000)
    Provider_Patient_Distance_Miles: float | None = Field(default=None, ge=0, le=25_000)
    Patient_Gender: str | None = None
    Patient_City: str | None = None
    Patient_State: str | None = None
    Provider_Type: str | None = None
    Provider_Specialty: str | None = None
    Provider_City: str | None = None
    Provider_State: str | None = None
    Diagnosis_Code: str | None = None
    Procedure_Code: str | None = None
    Admission_Type: str | None = None
    Discharge_Type: str | None = None
    Service_Type: str | None = None
    Claim_Submitted_Late: bool | None = None
    status: str | None = None
    notes: str | None = Field(default=None, max_length=2000)
    run_prediction: bool = True


class ClaimListResponse(BaseModel):
    items: list[dict[str, Any]]
    total: int
    page: int
    page_size: int
    total_pages: int
