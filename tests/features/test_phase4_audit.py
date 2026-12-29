"""Phase 4 audit tests: raw-match reproducibility, cutoffs, and input parity (Tasks 4.1-4.2)."""

from __future__ import annotations

import json
import math
import zipfile
from pathlib import Path

import pandas as pd

from src.data.delivery_parser import parse_match_deliveries
from src.data.normalise import UNKNOWN_BATTER
from src.data.snapshots import build_over_snapshots
from src.features.feature_builder import (
    DEFAULT_BATTER_AVG,
    DEFAULT_BATTER_SR,
    DEFAULT_PHASE_SR,
    FEATURE_COLUMNS,
    OUTPUT_DATASET_COLUMNS,
    build_snapshot_features,
)
from src.features.historical_store import HistoricalStore
from src.models.train_and_tune import (
    MATCH_STATE_FEATURES,
    RANDOM_SEED,
    build_estimator_pipeline,
)
from tests.models.test_sample_match import AGREED_INPUT_FIELDS

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
FILTERED_ZIP = ROOT_DIR / "data" / "raw" / "ipl_2023_2026.zip"


def _load_raw_match_deliveries(match_ids: list[str]) -> list[dict]:
    deliveries: list[dict] = []
    with zipfile.ZipFile(FILTERED_ZIP, "r") as zf:
        for mid in match_ids:
            data = json.loads(zf.read(f"{mid}.json").decode("utf-8"))
            deliveries.extend(parse_match_deliveries(mid, data))
    return deliveries


def test_raw_match_feature_reproduction_and_cutoff_enforcement() -> None:
    """Reproduce features from real 2023 matches and verify strict match_date < cutoff_date."""
    # First two matches of IPL 2023: 1359475 (2023-03-31) and 1359476 (2023-04-01)
    deliveries = _load_raw_match_deliveries(["1359475", "1359476"])
    store = HistoricalStore.from_deliveries(deliveries)

    m1_deliveries = [d for d in deliveries if d["match_id"] == "1359475"]
    m1_snaps, exclusions, _ = build_over_snapshots(m1_deliveries)
    assert not exclusions
    assert len(m1_snaps) == 19

    snap_10 = next(s for s in m1_snaps if s["overs_completed"] == 10)
    m1_date = snap_10["match_date"]

    # At m1_date, neither m1 (same day) nor m2 (future day) can appear in history
    feats = build_snapshot_features(snap_10, store, cutoff_date=m1_date)
    assert tuple(feats.keys()) == FEATURE_COLUMNS
    assert feats["venue_match_count"] == 0
    assert feats["team_rem_sample_count"] == 0
    assert feats["opp_rem_sample_count"] == 0
    assert feats["batter_a_prior_innings"] == 0

    # After m1_date (e.g. 2023-04-01), m1 IS visible in history
    feats_next_day = build_snapshot_features(snap_10, store, cutoff_date="2023-04-01")
    assert feats_next_day["venue_match_count"] == 1
    assert feats_next_day["team_rem_sample_count"] == 1
    assert feats_next_day["opp_rem_sample_count"] == 1


def test_training_and_prediction_input_names_order_and_parity() -> None:
    """Verify FEATURE_COLUMNS order, OUTPUT_DATASET_COLUMNS layout, and 14-input API parity."""
    assert len(FEATURE_COLUMNS) == 59
    assert OUTPUT_DATASET_COLUMNS[:6] == (
        "match_id",
        "match_date",
        "season",
        "batting_team",
        "bowling_team",
        "venue",
    )
    assert OUTPUT_DATASET_COLUMNS[6:-1] == FEATURE_COLUMNS
    assert OUTPUT_DATASET_COLUMNS[-1] == "remaining_runs"
    assert "final_score" not in FEATURE_COLUMNS
    assert "remaining_runs" not in FEATURE_COLUMNS

    deliveries = _load_raw_match_deliveries(["1359475"])
    store = HistoricalStore.from_deliveries(deliveries)
    snaps, _, _ = build_over_snapshots(deliveries)
    offline_row = next(s for s in snaps if s["overs_completed"] == 15)

    # Build a pure 14-field prediction payload (no match_id, final_score, remaining_runs)
    live_payload = {field: offline_row[field] for field in AGREED_INPUT_FIELDS}

    offline_feats = build_snapshot_features(
        offline_row, store, cutoff_date=offline_row["match_date"]
    )
    live_feats = build_snapshot_features(
        live_payload, store, cutoff_date=offline_row["match_date"]
    )
    assert list(offline_feats.keys()) == list(FEATURE_COLUMNS)
    assert list(live_feats.keys()) == list(FEATURE_COLUMNS)
    assert offline_feats == live_feats


def test_units_and_fallback_behaviour() -> None:
    """Verify units and fallback defaults for unknown batter, zero balls, and unseen venue."""
    empty_store = HistoricalStore.from_deliveries([])
    payload = {
        "batting_team": "Mumbai Indians",
        "bowling_team": "Chennai Super Kings",
        "venue": "Unseen Stadium",
        "overs_completed": 10,
        "current_score": 85,
        "wickets_lost": 2,
        "batter_a": UNKNOWN_BATTER,
        "runs_a": 0,
        "balls_a": 0,
        "batter_b": "Debut Batter",
        "runs_b": 12,
        "balls_b": 10,
        "last_5_runs": 40,
        "last_5_wickets": 1,
    }
    feats = build_snapshot_features(payload, empty_store, cutoff_date="2024-04-01")

    # Units checks
    assert feats["balls_left"] == 60
    assert feats["wickets_in_hand"] == 8
    assert feats["current_run_rate"] == 8.5
    assert feats["run_rate_projection"] == 170.0
    assert feats["recent_run_rate"] == 8.0

    # Canonical sort puts known batter first ('Debut Batter'), UNKNOWN_BATTER second
    assert feats["live_sr_a"] == 120.0
    assert feats["live_sr_b"] == DEFAULT_BATTER_SR
    assert feats["batter_b_prior_avg"] == DEFAULT_BATTER_AVG
    assert feats["batter_b_prior_sr"] == DEFAULT_BATTER_SR
    assert feats["batter_b_phase_sr"] == DEFAULT_PHASE_SR["middle"]
    assert feats["venue_match_count"] == 0
    assert all(math.isfinite(float(v)) for v in feats.values())


def test_reproduce_selected_model_sample_over_prediction() -> None:
    """Independently reproduce the selected model's prediction for a sample over (Task 4.3)."""
    summary_path = ROOT_DIR / "results" / "models" / "validation_summary.json"
    summary = json.loads(summary_path.read_text(encoding="utf-8"))
    selected = summary["selected_pipeline"]
    assert selected["model_family"] == "xgboost"
    assert selected["stage_name"] == "stage_1_match_state"
    assert tuple(selected["features"]) == MATCH_STATE_FEATURES

    deliveries = _load_raw_match_deliveries(["1359475", "1359476", "1359477", "1359478"])
    store = HistoricalStore.from_deliveries(deliveries)
    snaps, exclusions, _ = build_over_snapshots(deliveries)
    assert not exclusions

    train_rows = []
    for snap in snaps:
        if snap["match_id"] != "1359475":
            feats = build_snapshot_features(snap, store, cutoff_date=snap["match_date"])
            train_rows.append({**feats, "remaining_runs": snap["remaining_runs"]})

    train_df = pd.DataFrame(train_rows)
    x_train = train_df[list(MATCH_STATE_FEATURES)]
    y_train = train_df["remaining_runs"].astype(float)

    model_a = build_estimator_pipeline(
        selected["model_family"], selected["hyperparameters"], random_seed=RANDOM_SEED
    )
    model_b = build_estimator_pipeline(
        selected["model_family"], selected["hyperparameters"], random_seed=RANDOM_SEED
    )
    model_a.fit(x_train, y_train)
    model_b.fit(x_train, y_train)

    sample_snap = next(
        s for s in snaps if s["match_id"] == "1359475" and s["overs_completed"] == 15
    )
    offline_feats = build_snapshot_features(
        sample_snap, store, cutoff_date=sample_snap["match_date"]
    )
    live_payload = {field: sample_snap[field] for field in AGREED_INPUT_FIELDS}
    live_feats = build_snapshot_features(
        live_payload, store, cutoff_date=sample_snap["match_date"]
    )

    x_offline = pd.DataFrame([offline_feats])[list(MATCH_STATE_FEATURES)]
    x_live = pd.DataFrame([live_feats])[list(MATCH_STATE_FEATURES)]

    pred_rem_a = max(0.0, float(model_a.predict(x_offline)[0]))
    pred_rem_b = max(0.0, float(model_b.predict(x_live)[0]))
    assert math.isfinite(pred_rem_a)
    assert abs(pred_rem_a - pred_rem_b) < 1e-6

    pred_total = float(sample_snap["current_score"]) + pred_rem_a
    assert pred_total >= float(sample_snap["current_score"])
