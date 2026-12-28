"""Unit tests for Phase 3 validation feature-group comparison (Task 3.9)."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from src.analysis.feature_comparison import (
    FEATURE_GROUPS,
    compare_feature_groups,
    run_feature_comparison,
)
from src.features.feature_builder import FEATURE_COLUMNS


def _synthetic_multi_season_df() -> pd.DataFrame:
    rows = []
    for season in ("2023", "2024", "2025"):
        for m_idx in range(3):
            for ov in (5, 10, 15, 18):
                score = ov * (8 + m_idx)
                rem = (20 - ov) * (9 + m_idx)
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
                    "wickets_lost": m_idx + 1,
                    "wickets_in_hand": 9 - m_idx,
                    "balls_left": 6 * (20 - ov),
                    "current_run_rate": score / ov,
                    "run_rate_projection": score * 20 / ov,
                    "last_5_runs": 42,
                    "last_5_wickets": 1,
                    "remaining_runs": rem,
                })
                rows.append(row)
    return pd.DataFrame(rows)


def test_feature_groups_cover_all_59_features_without_duplicates() -> None:
    final_group_name, final_cols = FEATURE_GROUPS[-1]
    assert final_group_name == "all_features_plus_venue"
    assert len(final_cols) == len(FEATURE_COLUMNS)
    assert set(final_cols) == set(FEATURE_COLUMNS)


def test_compare_feature_groups_blocks_2026() -> None:
    df = _synthetic_multi_season_df()
    df.loc[0, "season"] = "2026"
    with pytest.raises(ValueError, match="2026"):
        compare_feature_groups(df)


def test_run_feature_comparison_writes_outputs(tmp_path: Path) -> None:
    csv_path = tmp_path / "development.csv"
    out_dir = tmp_path / "eda"
    _synthetic_multi_season_df().to_csv(csv_path, index=False)

    report = run_feature_comparison(dev_csv=csv_path, output_dir=out_dir)
    assert len(report["groups"]) == 6
    assert (out_dir / "feature_group_comparison.json").is_file()
    assert (out_dir / "feature_group_comparison.md").is_file()
    assert (out_dir / "feature_group_comparison.png").is_file()
