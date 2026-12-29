"""Unit tests for Phase 4 validation, staged features, and tuning (Tasks 4.4-4.8)."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from src.features.feature_builder import FEATURE_COLUMNS
from src.models.train_and_tune import (
    FEATURE_STAGES,
    run_and_save_validation_study,
    run_validation_study,
)


def _synthetic_dev_dataset() -> pd.DataFrame:
    rows = []
    for season in ("2023", "2024", "2025"):
        for m_idx in range(4):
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
                    "wickets_lost": m_idx % 5,
                    "wickets_in_hand": 10 - (m_idx % 5),
                    "balls_left": 6 * (20 - ov),
                    "current_run_rate": score / ov,
                    "run_rate_projection": score * 20 / ov,
                    "last_5_runs": 40 + m_idx,
                    "last_5_wickets": 1,
                    "remaining_runs": rem,
                })
                rows.append(row)
    return pd.DataFrame(rows)


def test_feature_stages_cover_all_56_non_recent_features_progressively() -> None:
    counts = [len(cols) for _, cols in FEATURE_STAGES]
    assert counts == sorted(counts)
    expected = set(FEATURE_COLUMNS) - {"last_5_runs", "last_5_wickets", "recent_run_rate"}
    assert counts[-1] == len(expected)
    assert set(FEATURE_STAGES[-1][1]) == expected


def test_run_validation_study_rejects_2026_data() -> None:
    df = _synthetic_dev_dataset()
    df.loc[0, "season"] = "2026"
    with pytest.raises(ValueError, match="2026"):
        run_validation_study(df)


def test_run_and_save_validation_study_writes_reports(tmp_path: Path) -> None:
    csv_path = tmp_path / "development.csv"
    results_dir = tmp_path / "results"
    _synthetic_dev_dataset().to_csv(csv_path, index=False)

    small_grids = {
        "linear_regression": [{}],
        "knn": [{"n_neighbors": 3, "weights": "uniform"}],
        "random_forest": [{"n_estimators": 10, "max_depth": 4, "min_samples_leaf": 2}],
        "xgboost": [{"n_estimators": 10, "max_depth": 2, "learning_rate": 0.1}],
    }
    df = pd.read_csv(csv_path)
    summary = run_validation_study(df, param_grids=small_grids)
    assert summary["total_trials"] == 4 * len(FEATURE_STAGES)
    assert summary["selected_pipeline"]["model_family"] in {
        "linear_regression",
        "knn",
        "random_forest",
        "xgboost",
    }
    assert set(summary["selected_pipeline"]["highlight_overs_mae"].keys()) == {"6", "10", "15", "19"}

    saved = run_and_save_validation_study(
        dev_csv=csv_path,
        results_dir=results_dir,
        param_grids=small_grids,
    )
    assert saved["selected_pipeline"]["mean_val_mae"] >= 0.0
    assert (results_dir / "validation_summary.json").is_file()
    assert (results_dir / "validation_report.md").is_file()
    assert (results_dir / "validation_comparison.png").is_file()


def test_hybrid_ridge_xgb_pipeline_fits_and_predicts_non_negative(tmp_path: Path) -> None:
    from src.models.train_and_tune import CURATED_DOMAIN_FEATURES, build_estimator_pipeline

    df = _synthetic_dev_dataset()
    cols = list(CURATED_DOMAIN_FEATURES)
    pipe = build_estimator_pipeline(
        "xgboost",
        {
            "architecture": "hybrid_ridge_xgb",
            "ridge_alpha": 20.0,
            "n_estimators": 10,
            "max_depth": 2,
            "learning_rate": 0.1,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "min_child_weight": 2,
            "reg_lambda": 5.0,
        },
        random_seed=42,
    )
    pipe.fit(df[cols].astype(float).to_numpy(), df["remaining_runs"].astype(float).to_numpy())
    preds = pipe.predict(df[cols].astype(float).to_numpy())
    assert len(preds) == len(df)
    assert (preds >= 0.0).all()
