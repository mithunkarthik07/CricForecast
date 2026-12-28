"""Unit tests for Phase 3 unknown-player, sparse-history & manual-entry audit (Task 3.8)."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from src.analysis.availability_audit import (
    audit_development_availability,
    classify_feature_availability,
    run_audit,
)
from src.features.feature_builder import FEATURE_COLUMNS


def _make_dev_rows() -> pd.DataFrame:
    rows = []
    for i in range(3):
        row = dict.fromkeys(FEATURE_COLUMNS, 10.0)
        row.update({
            "match_id": f"m{i}",
            "match_date": "2023-04-01",
            "season": "2023",
            "batter_a_prior_innings": 0 if i == 0 else 8,
            "batter_b_prior_innings": 3 if i == 1 else 12,
            "batter_a_form5_balls": 0 if i == 0 else 40,
            "balls_a": 0 if i == 0 else 15,
            "team_rem_sample_count": 2 if i == 2 else 10,
            "opp_rem_sample_count": 1 if i == 2 else 8,
            "venue_match_count": 0 if i == 1 else 6,
            "remaining_runs": 50,
        })
        rows.append(row)
    return pd.DataFrame(rows)


def test_classify_feature_availability_covers_all_59_features() -> None:
    avail = classify_feature_availability()
    covered = (
        avail["direct_from_14_inputs"]
        + avail["hybrid_live_with_prior_fallback"]
        + avail["backend_historical_lookup"]
    )
    assert len(covered) == len(FEATURE_COLUMNS)
    assert set(covered) == set(FEATURE_COLUMNS)
    assert "final_score" in avail["unavailable_during_manual_entry"]
    assert "remaining_runs" in avail["unavailable_during_manual_entry"]


def test_audit_detects_sparse_histories_and_blocks_2026() -> None:
    df = _make_dev_rows()
    audit = audit_development_availability(df)
    assert audit["missing_value_columns"] == {}
    assert audit["non_finite_columns"] == {}
    assert audit["sparse_history_counts"]["batter_a_no_prior_innings"] == 1
    assert audit["sparse_history_counts"]["venue_zero_prior_matches"] == 1

    df.loc[0, "season"] = "2026"
    with pytest.raises(ValueError, match="2026"):
        audit_development_availability(df)


def test_run_audit_writes_reports(tmp_path: Path) -> None:
    csv_path = tmp_path / "development.csv"
    out_dir = tmp_path / "eda"
    _make_dev_rows().to_csv(csv_path, index=False)

    audit = run_audit(dev_csv=csv_path, snapshots_csv=tmp_path / "missing.csv", output_dir=out_dir)
    assert audit["row_count"] == 3
    assert (out_dir / "availability_audit.json").is_file()
    assert (out_dir / "availability_audit.md").is_file()
