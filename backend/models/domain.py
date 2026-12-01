"""MongoDB collection metadata and operational schema constants."""

from __future__ import annotations

CLAIM_STATUSES = [
    "Pending",
    "Under Review",
    "Flagged",
    "Cleared",
    "Confirmed Fraud",
    "Rejected",
]

INVESTIGATION_STATUSES = [
    "Open",
    "In Progress",
    "Pending Documentation",
    "Closed",
]

INVESTIGATION_PRIORITIES = ["Low", "Medium", "High", "Critical"]

INVESTIGATION_DECISIONS = [
    "Confirmed Fraud",
    "Cleared / Legitimate",
    "Inconclusive",
]
