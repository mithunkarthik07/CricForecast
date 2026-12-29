"""Form-to-API parity tests between React frontend inputs and offline model (Task 5.15)."""

from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient
from sklearn.dummy import DummyRegressor
from sklearn.pipeline import Pipeline

from backend.main import create_app
from backend.service import CricForecastService
from src.features.historical_store import HistoricalStore
from src.models.predict import predict_from_snapshot
from src.models.train_and_tune import MATCH_STATE_FEATURES

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
PREDICTOR_TSX = ROOT_DIR / "frontend" / "src" / "pages" / "PredictorPage.tsx"


def _load_frontend_initial_form() -> dict[str, object]:
    text = PREDICTOR_TSX.read_text(encoding="utf-8")
    match = re.search(r"const INITIAL_FORM:\s*PredictionRequest\s*=\s*(\{.*?\});", text, re.S)
    assert match is not None, "INITIAL_FORM block not found in PredictorPage.tsx"
    raw = match.group(1)
    # Quote object keys and remove trailing commas to parse as JSON
    json_like = re.sub(r"(\b[a-zA-Z0-9_]+\b)\s*:", r'"\1":', raw)
    json_like = re.sub(r",\s*}", "}", json_like)
    return json.loads(json_like)


def test_frontend_initial_form_matches_api_and_offline_prediction() -> None:
    form_payload = _load_frontend_initial_form()
    assert len(form_payload) == 14

    store = HistoricalStore.from_deliveries([])
    dummy = DummyRegressor(strategy="constant", constant=61.25)
    dummy.fit(np.zeros((2, len(MATCH_STATE_FEATURES))), np.array([61.25, 61.25]))
    bundle = {
        "pipeline": Pipeline([("model", dummy)]),
        "model_version": "cricforecast-xgb-v1.0.0",
        "feature_order": list(MATCH_STATE_FEATURES),
        "cutoff_date": "2026-05-31",
    }
    svc = CricForecastService(bundle=bundle, store=store)
    client = TestClient(create_app(svc))

    resp = client.post("/predict", json=form_payload)
    assert resp.status_code == 200
    api_body = resp.json()

    offline = predict_from_snapshot(
        form_payload,
        bundle=bundle,
        store=store,
        cutoff_date="9999-12-31",
    )
    assert api_body["predicted_remaining_runs"] == offline["predicted_remaining_runs"]
    assert api_body["predicted_final_score"] == offline["predicted_final_score"]
    assert api_body["run_rate_projection"] == pytest.approx(offline["run_rate_projection"])
    assert api_body["warnings"] == api_body["fallback_warnings"]
