"""Unit tests for locked 2026 evaluation, production refit, and inference (Tasks 4.9-4.11)."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import pytest

from src.features.feature_builder import FEATURE_COLUMNS
from src.features.historical_store import HistoricalStore
from src.models.evaluate_and_package import (
    evaluate_locked_model_on_2026,
    load_frozen_selection,
    run_evaluate_and_package,
)
from src.models.predict import load_production_bundle, predict_from_snapshot
from src.models.train_and_tune import MATCH_STATE_FEATURES


def _make_dataset(seasons: tuple[str, ...]) -> pd.DataFrame:
    rows = []
    for season in seasons:
        for m_idx in range(3):
            for ov in (6, 10, 15, 19):
                score = ov * (8 + m_idx)
                rem = max(0, (20 - ov) * (9 + m_idx))
                row = dict.fromkeys(FEATURE_COLUMNS, float(ov + m_idx))
                row.update({
                    "match_id": f"m_{season}_{m_idx}",
                    "match_date": f"{season}-04-0{m_idx + 1}",
                    "season": season,
                    "batting_team": "Chennai Super Kings",
                    "bowling_team": "Mumbai Indians",
                    "venue": "Wankhede Stadium, Mumbai",
                    "overs_completed": ov,
                    "current_score": score,
                    "wickets_lost": m_idx,
                    "wickets_in_hand": 10 - m_idx,
                    "balls_left": 6 * (20 - ov),
                    "current_run_rate": score / ov,
                    "run_rate_projection": score * 20 / ov,
                    "last_5_runs": 42,
                    "last_5_wickets": 1,
                    "remaining_runs": rem,
                })
                rows.append(row)
    return pd.DataFrame(rows)


def _frozen_config() -> dict:
    return {
        "model_family": "xgboost",
        "stage_name": "stage_1_match_state",
        "features": list(MATCH_STATE_FEATURES),
        "params": {"n_estimators": 10, "max_depth": 2, "learning_rate": 0.1},
        "random_seed": 42,
        "validation_mean_mae": 10.0,
    }


def test_evaluate_locked_model_blocks_2026_in_dev() -> None:
    dev_df = _make_dataset(("2023", "2024", "2025", "2026"))
    test_df = _make_dataset(("2026",))
    with pytest.raises(ValueError, match="must not contain 2026"):
        evaluate_locked_model_on_2026(dev_df, test_df, _frozen_config())


def test_run_evaluate_and_package_and_predict_end_to_end(tmp_path: Path) -> None:
    dev_df = _make_dataset(("2023", "2024", "2025"))
    test_df = _make_dataset(("2026",))
    full_df = pd.concat([dev_df, test_df], ignore_index=True)

    dev_csv = tmp_path / "development.csv"
    test_csv = tmp_path / "test_2026.csv"
    full_csv = tmp_path / "model_dataset.csv"
    val_json = tmp_path / "validation_summary.json"
    results_dir = tmp_path / "results"
    models_dir = tmp_path / "models"

    dev_df.to_csv(dev_csv, index=False)
    test_df.to_csv(test_csv, index=False)
    full_df.to_csv(full_csv, index=False)
    val_json.write_text(
        json.dumps({"random_seed": 42, "selected_pipeline": {**_frozen_config(), "mean_val_mae": 10.0}}),
        encoding="utf-8",
    )

    loaded = load_frozen_selection(val_json)
    assert loaded["features"] == list(MATCH_STATE_FEATURES)

    report, manifest = run_evaluate_and_package(
        dev_csv=dev_csv,
        test_csv=test_csv,
        full_csv=full_csv,
        deliveries_csv=tmp_path / "missing_deliveries.csv",
        validation_summary_path=val_json,
        results_dir=results_dir,
        models_dir=models_dir,
    )

    assert report["test_dataset"]["seasons"] == ["2026"]
    assert manifest["refit_seasons"] == ["2023", "2024", "2025", "2026"]
    assert manifest["cutoff_date"] == "2026-04-03"
    assert (models_dir / "locked_2023_2025_model.joblib").is_file()
    assert (models_dir / "production_model.joblib").is_file()
    assert (results_dir / "test_2026_predictions.csv").is_file()
    assert (results_dir / "test_2026_report.json").is_file()
    assert (results_dir / "test_2026_report.md").is_file()
    assert (results_dir / "test_2026_evaluation.png").is_file()
    assert (results_dir / "production_manifest.json").is_file()

    bundle = load_production_bundle(models_dir / "production_model.joblib")
    store = HistoricalStore.from_deliveries([])
    prediction = predict_from_snapshot(
        {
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
        },
        bundle=bundle,
        store=store,
        cutoff_date="2026-06-01",
    )
    assert prediction["predicted_remaining_runs"] >= 0.0
    assert prediction["predicted_final_score"] >= 150.0
    assert prediction["run_rate_projection"] == pytest.approx(200.0)
    assert prediction["feature_order"] == list(MATCH_STATE_FEATURES)
