"""Unit tests for Phase 3 EDA distribution and correlation module (Task 3.7)."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from src.analysis.eda_plots import compute_eda_summary, run_eda
from src.features.feature_builder import FEATURE_COLUMNS


def _synthetic_dev_df() -> pd.DataFrame:
    rows = []
    for idx, (season, ov, score, rem, wkts) in enumerate([
        ("2023", 5, 42, 138, 1),
        ("2023", 10, 88, 92, 2),
        ("2023", 15, 140, 48, 3),
        ("2024", 15, 155, 55, 2),
        ("2025", 15, 130, 35, 5),
        ("2025", 18, 165, 20, 6),
    ]):
        row = {col: float(idx + 1) for col in FEATURE_COLUMNS}
        row.update({
            "match_id": f"m_{season}",
            "match_date": f"{season}-04-01",
            "season": season,
            "batting_team": "Chennai Super Kings",
            "bowling_team": "Mumbai Indians",
            "venue": "Wankhede Stadium, Mumbai",
            "overs_completed": ov,
            "current_score": score,
            "wickets_lost": wkts,
            "wickets_in_hand": 10 - wkts,
            "balls_left": 6 * (20 - ov),
            "current_run_rate": score / ov,
            "run_rate_projection": score * 20 / ov,
            "last_5_runs": 40,
            "last_5_wickets": 1,
            "remaining_runs": rem,
        })
        rows.append(row)
    return pd.DataFrame(rows)


def test_compute_eda_summary_blocks_2026() -> None:
    df = _synthetic_dev_df()
    df.loc[0, "season"] = "2026"
    with pytest.raises(ValueError, match="2026"):
        compute_eda_summary(df)


def test_run_eda_generates_charts_and_reports(tmp_path: Path) -> None:
    csv_path = tmp_path / "development.csv"
    out_dir = tmp_path / "eda"
    _synthetic_dev_df().to_csv(csv_path, index=False)

    summary = run_eda(dev_csv=csv_path, output_dir=out_dir)
    assert summary["row_count"] == 6
    assert "2026" not in summary["seasons"]
    assert (out_dir / "target_and_state_distributions.png").is_file()
    assert (out_dir / "top_feature_correlations.png").is_file()
    assert (out_dir / "eda_summary.json").is_file()
    assert (out_dir / "eda_summary.md").is_file()
