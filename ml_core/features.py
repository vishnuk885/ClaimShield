"""Shared scikit-learn compatible feature engineering transformer for ClaimShield.

Both the offline training notebook and the FastAPI inference service import
ClaimFeatureEngineer from this module so that joblib serialization/deserialization
and preprocessing remain 100% identical between training and inference.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

TARGET_COLUMN = "Is_Fraudulent"

IDENTIFIER_COLUMNS = [
    "Patient_ID",
    "Policy_Number",
    "Claim_ID",
    "Hospital_ID",
]

DATE_COLUMNS = [
    "Claim_Date",
    "Service_Date",
    "Policy_Expiration_Date",
]

NUMERIC_FEATURES = [
    "Claim_Amount",
    "Patient_Age",
    "Number_of_Procedures",
    "Length_of_Stay_Days",
    "Deductible_Amount",
    "CoPay_Amount",
    "Number_of_Previous_Claims_Patient",
    "Number_of_Previous_Claims_Provider",
    "Provider_Patient_Distance_Miles",
]

CATEGORICAL_FEATURES = [
    "Patient_Gender",
    "Patient_City",
    "Patient_State",
    "Provider_Type",
    "Provider_Specialty",
    "Provider_City",
    "Provider_State",
    "Diagnosis_Code",
    "Procedure_Code",
    "Admission_Type",
    "Discharge_Type",
    "Service_Type",
]

BOOLEAN_FEATURES = [
    "Claim_Submitted_Late",
]

RAW_INPUT_COLUMNS = DATE_COLUMNS + NUMERIC_FEATURES + CATEGORICAL_FEATURES + BOOLEAN_FEATURES

ENGINEERED_NUM_FEATURES = [
    "Days_To_Submit",
    "Days_Until_Policy_Expiry",
    "Claim_Month",
    "Claim_DayOfWeek",
    "Service_Month",
    "Claim_Amount_Log",
    "Amount_Per_Procedure",
    "Amount_Per_Stay_Day",
    "Total_Out_Of_Pocket",
    "Out_Of_Pocket_Ratio",
    "Out_Of_State_Flag",
    "Out_Of_City_Flag",
    "High_Distance_Flag",
    "Is_Specialist_Office",
    "Claim_Submitted_Late_Int",
]

ENGINEERED_CAT_FEATURES = [
    "Provider_Risk_Combo",
    "Service_Admission_Combo",
]

ENGINEERED_FEATURES = ENGINEERED_NUM_FEATURES + ENGINEERED_CAT_FEATURES

MODEL_NUM_FEATURES = NUMERIC_FEATURES + ENGINEERED_NUM_FEATURES
MODEL_CAT_FEATURES = CATEGORICAL_FEATURES + ENGINEERED_CAT_FEATURES


def _coerce_bool_series(series: pd.Series) -> pd.Series:
    """Convert boolean, string, or integer truthy series cleanly to 0/1 ints."""
    if pd.api.types.is_bool_dtype(series):
        return series.astype(int)
    if pd.api.types.is_numeric_dtype(series):
        return (series.fillna(0) != 0).astype(int)
    return (
        series.astype(str)
        .str.strip()
        .str.lower()
        .isin({"true", "1", "yes", "y"})
        .astype(int)
    )


class ClaimFeatureEngineer(BaseEstimator, TransformerMixin):
    """Stateless row-wise feature engineering transformer for healthcare claims.

    Computes temporal lags, billing ratios, geographic mismatch flags, and
    domain-specific provider/service interaction terms strictly from single-claim
    inputs available at prediction time (no cross-row or target leakage).
    """

    def fit(self, X: pd.DataFrame, y: Any = None) -> "ClaimFeatureEngineer":
        self.feature_names_in_ = list(X.columns) if isinstance(X, pd.DataFrame) else None
        self.output_columns_ = MODEL_NUM_FEATURES + MODEL_CAT_FEATURES
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        if not isinstance(X, pd.DataFrame):
            X = pd.DataFrame(X, columns=RAW_INPUT_COLUMNS)

        df = X.copy()

        # Drop identifiers / target if accidentally passed
        drop_extra = [c for c in IDENTIFIER_COLUMNS + [TARGET_COLUMN] if c in df.columns]
        if drop_extra:
            df = df.drop(columns=drop_extra)

        # Ensure required raw columns exist
        for col in RAW_INPUT_COLUMNS:
            if col not in df.columns:
                df[col] = np.nan

        # Parse dates safely
        claim_dt = pd.to_datetime(df["Claim_Date"], errors="coerce")
        service_dt = pd.to_datetime(df["Service_Date"], errors="coerce")
        expiry_dt = pd.to_datetime(df["Policy_Expiration_Date"], errors="coerce")

        # Coerce numeric columns
        for col in NUMERIC_FEATURES:
            df[col] = pd.to_numeric(df[col], errors="coerce")

        # Coerce categorical columns cleanly (especially integer CPT Procedure_Code)
        for col in CATEGORICAL_FEATURES:
            if col == "Procedure_Code":
                df[col] = (
                    df[col]
                    .fillna("UNKNOWN")
                    .astype(str)
                    .str.replace(r"\.0$", "", regex=True)
                    .str.strip()
                )
            else:
                df[col] = df[col].fillna("UNKNOWN").astype(str).str.strip()

        # Temporal engineered features
        days_to_submit = (claim_dt - service_dt).dt.days
        df["Days_To_Submit"] = days_to_submit.clip(lower=0)
        df["Days_Until_Policy_Expiry"] = (expiry_dt - claim_dt).dt.days
        df["Claim_Month"] = claim_dt.dt.month
        df["Claim_DayOfWeek"] = claim_dt.dt.dayofweek
        df["Service_Month"] = service_dt.dt.month

        # Financial & utilization ratios
        claim_amt = df["Claim_Amount"].clip(lower=0)
        n_proc = df["Number_of_Procedures"].clip(lower=1)
        los = df["Length_of_Stay_Days"].clip(lower=0)
        deductible = df["Deductible_Amount"].clip(lower=0)
        copay = df["CoPay_Amount"].clip(lower=0)

        df["Claim_Amount_Log"] = np.log1p(claim_amt)
        df["Amount_Per_Procedure"] = claim_amt / n_proc
        df["Amount_Per_Stay_Day"] = claim_amt / (los + 1.0)
        df["Total_Out_Of_Pocket"] = deductible + copay
        df["Out_Of_Pocket_Ratio"] = df["Total_Out_Of_Pocket"] / np.maximum(claim_amt, 1.0)

        # Geographic & clinical context indicators
        df["Out_Of_State_Flag"] = (df["Patient_State"] != df["Provider_State"]).astype(int)
        df["Out_Of_City_Flag"] = (df["Patient_City"] != df["Provider_City"]).astype(int)
        df["High_Distance_Flag"] = (df["Provider_Patient_Distance_Miles"] > 500.0).astype(int)
        df["Is_Specialist_Office"] = (df["Provider_Type"] == "Specialist Office").astype(int)
        df["Claim_Submitted_Late_Int"] = _coerce_bool_series(df["Claim_Submitted_Late"])

        # Interaction categoricals
        df["Provider_Risk_Combo"] = df["Provider_Type"] + "__" + df["Provider_Specialty"]
        df["Service_Admission_Combo"] = df["Service_Type"] + "__" + df["Admission_Type"]

        return df[MODEL_NUM_FEATURES + MODEL_CAT_FEATURES]

    def get_feature_names_out(self, input_features: Any = None) -> np.ndarray:
        return np.array(MODEL_NUM_FEATURES + MODEL_CAT_FEATURES, dtype=object)
