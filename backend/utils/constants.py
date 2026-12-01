"""Role constants and shared helpers."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    CLAIMS_OFFICER = "CLAIMS_OFFICER"
    FRAUD_ANALYST = "FRAUD_ANALYST"
    AUDITOR = "AUDITOR"


ALL_ROLES = {r.value for r in UserRole}
INVESTIGATOR_ROLES = {UserRole.ADMIN.value, UserRole.FRAUD_ANALYST.value, UserRole.AUDITOR.value}


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def utc_iso() -> str:
    return utc_now().isoformat()
