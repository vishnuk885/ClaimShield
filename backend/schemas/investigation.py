"""Pydantic schemas for Investigations and Reports."""

from __future__ import annotations

from pydantic import BaseModel, Field


class InvestigationCreate(BaseModel):
    claim_record_id: str = Field(..., min_length=1)
    priority: str = Field(default="High", pattern=r"^(Low|Medium|High|Critical)$")
    assigned_to_user_id: str | None = None
    summary: str = Field(..., min_length=5, max_length=2000)


class InvestigationUpdate(BaseModel):
    status: str | None = Field(default=None, pattern=r"^(Open|In Progress|Pending Documentation|Closed)$")
    priority: str | None = Field(default=None, pattern=r"^(Low|Medium|High|Critical)$")
    assigned_to_user_id: str | None = None
    summary: str | None = Field(default=None, min_length=5, max_length=2000)


class InvestigationNoteRequest(BaseModel):
    note: str = Field(..., min_length=2, max_length=2000)


class InvestigationDecisionRequest(BaseModel):
    final_decision: str = Field(..., pattern=r"^(Confirmed Fraud|Cleared / Legitimate|Inconclusive)$")
    decision_rationale: str = Field(..., min_length=10, max_length=3000)


class ReportGenerateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    report_type: str = Field(default="FRAUD_SUMMARY", pattern=r"^(FRAUD_SUMMARY|INVESTIGATION_AUDIT|MODEL_EVALUATION)$")
    notes: str | None = Field(default=None, max_length=1000)
