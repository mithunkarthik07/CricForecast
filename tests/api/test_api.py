"""API endpoint and validation tests for the FastAPI backend (Tasks 5.11-5.14)."""

from __future__ import annotations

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


def _make_dummy_service(*, with_model: bool = True) -> tuple[CricForecastService, dict | None]:
    store = HistoricalStore.from_deliveries([])
    if not with_model:
        svc = CricForecastService(
            model_path=pytest.importorskip("pathlib").Path("/nonexistent/model.joblib"),
            store_path=pytest.importorskip("pathlib").Path("/nonexistent/store.joblib"),
            bundle=None,
            store=store,
        )
        return svc, None

    dummy = DummyRegressor(strategy="constant", constant=58.5)
    dummy.fit(np.zeros((2, len(MATCH_STATE_FEATURES))), np.array([58.5, 58.5]))
    pipe = Pipeline([("model", dummy)])
    bundle = {
        "pipeline": pipe,
        "model_version": "cricforecast-xgb-v1.0.0",
        "feature_order": list(MATCH_STATE_FEATURES),
        "cutoff_date": "2026-05-31",
    }
    svc = CricForecastService(bundle=bundle, store=store)
    return svc, bundle


def _sample_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "batting_team": "Royal Challengers Bengaluru",
        "bowling_team": "Chennai Super Kings",
        "venue": "M. Chinnaswamy Stadium",
        "overs_completed": 15,
        "current_score": 150,
        "wickets_lost": 3,
        "batter_a": "Virat Kohli",
        "runs_a": 78,
        "balls_a": 45,
        "batter_b": "Tim David",
        "runs_b": 24,
        "balls_b": 12,
        "last_5_runs": 52,
        "last_5_wickets": 1,
    }
    payload.update(overrides)
    return payload


def test_health_ready_and_missing_model_503() -> None:
    svc_ok, _ = _make_dummy_service(with_model=True)
    client_ok = TestClient(create_app(svc_ok))
    resp = client_ok.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert resp.json()["model_loaded"] is True
    assert resp.json()["model_version"] == "cricforecast-xgb-v1.0.0"

    svc_missing, _ = _make_dummy_service(with_model=False)
    client_missing = TestClient(create_app(svc_missing))
    resp_err = client_missing.get("/health")
    assert resp_err.status_code == 503
    assert resp_err.json()["detail"]["code"] == "MODEL_UNAVAILABLE"

    pred_err = client_missing.post("/predict", json=_sample_payload())
    assert pred_err.status_code == 503
    assert pred_err.json()["detail"]["code"] == "MODEL_UNAVAILABLE"


def test_options_returns_canonical_teams_venues_and_players() -> None:
    svc, _ = _make_dummy_service()
    client = TestClient(create_app(svc))
    resp = client.get("/options")
    assert resp.status_code == 200
    data = resp.json()
    assert data["unknown_batter_label"] == "Unknown"
    assert "Chennai Super Kings" in data["teams"]
    assert "Royal Challengers Bengaluru" in data["teams"]
    assert len(data["teams"]) == 10
    assert len(data["venues"]) >= 10
    assert len(data["players"]) >= 100


def test_predict_matches_offline_helper_and_flags_unknown_batter() -> None:
    svc, bundle = _make_dummy_service()
    assert bundle is not None
    client = TestClient(create_app(svc))

    payload = _sample_payload(batter_b="Unknown", runs_b=0, balls_b=0)
    resp = client.post("/predict", json=payload)
    assert resp.status_code == 200
    body = resp.json()

    offline = predict_from_snapshot(
        payload,
        bundle=bundle,
        store=HistoricalStore.from_deliveries([]),
        cutoff_date="9999-12-31",
    )
    assert body["predicted_remaining_runs"] == offline["predicted_remaining_runs"]
    assert body["predicted_final_score"] == offline["predicted_final_score"]
    assert body["run_rate_projection"] == pytest.approx(200.0)
    assert body["difference_vs_run_rate"] == pytest.approx(
        body["predicted_final_score"] - 200.0
    )
    assert body["model_version"] == "cricforecast-xgb-v1.0.0"
    assert any("Unknown" in w for w in body["warnings"])


@pytest.mark.parametrize(
    ("overrides", "expected_field"),
    [
        ({"bowling_team": "Royal Challengers Bangalore"}, "bowling_team"),
        ({"batter_b": "Virat Kohli"}, "batter_b"),
        ({"overs_completed": 0}, "overs_completed"),
        ({"overs_completed": 20}, "overs_completed"),
        ({"wickets_lost": 10}, "wickets_lost"),
        ({"current_score": -1, "last_5_runs": 0}, "current_score"),
        ({"runs_a": -5}, "runs_a"),
        ({"balls_b": -1}, "balls_b"),
        ({"last_5_runs": 160}, "last_5_runs"),
        ({"last_5_wickets": 4}, "last_5_wickets"),
    ],
)
def test_predict_rejects_invalid_inputs_with_field_errors(
    overrides: dict[str, object],
    expected_field: str,
) -> None:
    svc, _ = _make_dummy_service()
    client = TestClient(create_app(svc))

    resp = client.post("/predict", json=_sample_payload(**overrides))
    assert resp.status_code == 422
    detail = resp.json()["detail"]
    assert detail["code"] == "VALIDATION_ERROR"
    assert expected_field in detail["field_errors"]


def test_analytics_and_evaluation_endpoints_expose_versioned_reports() -> None:
    svc, _ = _make_dummy_service()
    client = TestClient(create_app(svc))

    analytics = client.get("/analytics")
    assert analytics.status_code == 200
    a_data = analytics.json()
    assert a_data["dataset_scope"] == "development_2023_2025"
    assert a_data["row_count"] == 4067
    assert a_data["match_count"] == 215

    evaluation = client.get("/evaluation")
    assert evaluation.status_code == 200
    e_data = evaluation.json()
    assert e_data["model_version"] == "cricforecast-xgb-v1.0.0"
    assert "Validation" in e_data["validation"]["label"]
    assert "Held-Out 2026" in e_data["held_out_test_2026"]["label"]
    assert "No Held-Out Scores Attributed" in e_data["production_refit"]["label"]
    assert e_data["held_out_test_2026"]["ml_model"]["mae"] == pytest.approx(18.33, abs=0.05)
