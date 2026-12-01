"""ML pipeline, feature schema, and joblib reload verification tests."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml_core.features import (
    MODEL_CAT_FEATURES,
    MODEL_NUM_FEATURES,
    RAW_INPUT_COLUMNS,
    TARGET_COLUMN,
    ClaimFeatureEngineer,
)


def test_dataset_and_schema():
    csv_path = ROOT_DIR / "dataset" / "synthetic_health_claims.csv"
    assert csv_path.exists(), "Primary dataset missing"
    df = pd.read_csv(csv_path)
    assert len(df) == 20100
    assert TARGET_COLUMN in df.columns
    for col in RAW_INPUT_COLUMNS:
        assert col in df.columns, f"Missing raw feature {col}"


def test_feature_engineer_output():
    csv_path = ROOT_DIR / "dataset" / "synthetic_health_claims.csv"
    df = pd.read_csv(csv_path).head(10)
    fe = ClaimFeatureEngineer()
    transformed = fe.fit_transform(df[RAW_INPUT_COLUMNS])
    expected_cols = MODEL_NUM_FEATURES + MODEL_CAT_FEATURES
    assert list(transformed.columns) == expected_cols
    assert transformed.shape == (10, len(expected_cols))


def test_saved_artifacts_and_reload_consistency():
    models_dir = ROOT_DIR / "models"
    joblib_path = models_dir / "model_pipeline.joblib"
    meta_path = models_dir / "model_metadata.json"
    eval_path = models_dir / "model_evaluation.json"
    comp_path = models_dir / "model_comparison.json"

    assert joblib_path.exists() and joblib_path.stat().st_size > 1000
    assert meta_path.exists()
    assert eval_path.exists()
    assert comp_path.exists()

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    assert meta["target_column"] == "Is_Fraudulent"
    assert meta["dataset_is_synthetic"] is True

    pipe1 = joblib.load(joblib_path)
    pipe2 = joblib.load(joblib_path)

    df_sample = pd.read_csv(ROOT_DIR / "dataset" / "synthetic_health_claims.csv").head(5)[RAW_INPUT_COLUMNS]
    p1 = pipe1.predict_proba(df_sample)
    p2 = pipe2.predict_proba(df_sample)
    preds = pipe1.predict(df_sample)

    assert p1.shape == (5, 2)
    assert np.allclose(p1, p2, atol=1e-12)
    assert np.allclose(p1.sum(axis=1), 1.0, atol=1e-6)
    assert set(preds.tolist()).issubset({0, 1})
