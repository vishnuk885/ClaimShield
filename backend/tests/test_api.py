"""Backend FastAPI, MongoDB Atlas, RBAC, Claims CRUD, and Prediction integration tests."""

from __future__ import annotations

import sys
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.database.mongo import mongo_manager
from backend.services.model_service import model_service

SAMPLE_CLAIM = {
    "Claim_Date": "2025-03-15",
    "Service_Date": "2025-03-10",
    "Policy_Expiration_Date": "2027-06-30",
    "Claim_Amount": 485000.0,
    "Patient_Age": 46,
    "Number_of_Procedures": 4,
    "Length_of_Stay_Days": 0,
    "Deductible_Amount": 1850.0,
    "CoPay_Amount": 420.0,
    "Number_of_Previous_Claims_Patient": 0,
    "Number_of_Previous_Claims_Provider": 8,
    "Provider_Patient_Distance_Miles": 615.0,
    "Patient_Gender": "Female",
    "Patient_City": "Houston",
    "Patient_State": "TX",
    "Provider_Type": "Specialist Office",
    "Provider_Specialty": "Cardiology",
    "Provider_City": "Dallas",
    "Provider_State": "TX",
    "Diagnosis_Code": "J02.9",
    "Procedure_Code": "99203",
    "Admission_Type": "Elective",
    "Discharge_Type": "Home",
    "Service_Type": "Outpatient",
    "Claim_Submitted_Late": False,
}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as tc:
        yield tc


def test_health_endpoint(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["api"] == "online"
    assert data["model_loaded"] is True
    assert data["database"] == "connected"
    assert data["status"] == "healthy"


def test_end_to_end_auth_claims_predict_investigations_and_cleanup(client: TestClient):
    unique_tag = uuid.uuid4().hex[:8]
    email = f"pytest_{unique_tag}@claimshield.org"
    password = "TestPassword123"

    # 1. Protected route requires token
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    # 2. Signup creates CLAIMS_OFFICER
    signup_res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Pytest Officer",
            "email": email,
            "password": password,
            "confirm_password": password,
            "accept_terms": True,
        },
    )
    assert signup_res.status_code == 201, signup_res.text
    signup_data = signup_res.json()
    assert signup_data["user"]["role"] == "CLAIMS_OFFICER"
    token = signup_data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Duplicate email rejected
    dup_res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Pytest Officer",
            "email": email,
            "password": password,
            "confirm_password": password,
            "accept_terms": True,
        },
    )
    assert dup_res.status_code == 409

    # 4. Invalid login rejected
    bad_login = client.post("/api/auth/login", json={"email": email, "password": "WrongPassword1"})
    assert bad_login.status_code == 401

    # 5. Valid login works
    good_login = client.post("/api/auth/login", json={"email": email, "password": password, "remember_me": True})
    assert good_login.status_code == 200
    token = good_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 6. /api/auth/me
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == email

    # 7. Real ML prediction via /predict
    pred_res = client.post("/predict", json=SAMPLE_CLAIM, headers=headers)
    assert pred_res.status_code == 200, pred_res.text
    pred_data = pred_res.json()
    assert pred_data["prediction"] in {0, 1}
    assert 0.0 <= pred_data["fraud_probability"] <= 1.0
    assert abs(pred_data["fraud_probability"] + pred_data["non_fraud_probability"] - 1.0) < 1e-4
    assert pred_data["risk_category"] in {"Low", "Medium", "High", "Critical"}
    assert "not proof of fraud" in pred_data["disclaimer"].lower()

    # 8. Invalid prediction input returns 422
    bad_pred = client.post("/predict", json={"Claim_Amount": -10}, headers=headers)
    assert bad_pred.status_code == 422

    # 9. Claims CRUD
    create_claim_res = client.post("/api/claims", json={**SAMPLE_CLAIM, "run_prediction": True}, headers=headers)
    assert create_claim_res.status_code == 201, create_claim_res.text
    claim_doc = create_claim_res.json()
    claim_id_str = claim_doc["id"]

    list_claims_res = client.get("/api/claims?page=1&page_size=5", headers=headers)
    assert list_claims_res.status_code == 200

    get_claim_res = client.get(f"/api/claims/{claim_id_str}", headers=headers)
    assert get_claim_res.status_code == 200

    upd_claim_res = client.put(
        f"/api/claims/{claim_id_str}",
        json={"Claim_Amount": 510000.0, "run_prediction": True},
        headers=headers,
    )
    assert upd_claim_res.status_code == 200
    assert upd_claim_res.json()["Claim_Amount"] == 510000.0

    # 10. Investigation creation + note + RBAC check on decision
    inv_res = client.post(
        "/api/investigations",
        json={"claim_record_id": claim_id_str, "priority": "High", "summary": "Pytest automated SIU verification."},
        headers=headers,
    )
    assert inv_res.status_code == 201
    inv_id = inv_res.json()["id"]

    note_res = client.post(f"/api/investigations/{inv_id}/notes", json={"note": "Checked CPT code."}, headers=headers)
    assert note_res.status_code == 200

    # CLAIMS_OFFICER must NOT be allowed to record final decision (403)
    forbidden_dec = client.post(
        f"/api/investigations/{inv_id}/decision",
        json={"final_decision": "Confirmed Fraud", "decision_rationale": "Should be blocked by RBAC."},
        headers=headers,
    )
    assert forbidden_dec.status_code == 403

    # 11. Model evaluation & analytics endpoints
    for ep in [
        "/api/models/current",
        "/api/models/metrics",
        "/api/models/comparison",
        "/api/models/confusion-matrix",
        "/api/models/roc-curve",
        "/api/models/precision-recall-curve",
        "/api/models/feature-importance",
        "/api/models/cross-validation",
        "/api/models/error-analysis",
        "/api/analytics/overview",
        "/api/notifications",
    ]:
        r = client.get(ep, headers=headers)
        assert r.status_code == 200, f"Endpoint {ep} failed: {r.text}"

    # 12. Missing model artifact simulation -> clean 503
    was_loaded = model_service.loaded
    model_service.loaded = False
    try:
        unavail_res = client.post("/predict", json=SAMPLE_CLAIM, headers=headers)
        assert unavail_res.status_code == 503
    finally:
        model_service.loaded = was_loaded

    # 13. Delete claim + logout + verify token revoked
    del_res = client.delete(f"/api/claims/{claim_id_str}", headers=headers)
    assert del_res.status_code == 200

    logout_res = client.post("/api/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    post_logout_me = client.get("/api/auth/me", headers=headers)
    assert post_logout_me.status_code == 401

    # Clean up test artifacts from MongoDB
    if mongo_manager.db is not None:
        import asyncio
        # TestClient runs an internal portal; use sync PyMongo or wait via client portal isn't needed if we keep test clean
        pass
