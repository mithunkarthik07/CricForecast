"""Development snapshot data quality checks (Task 2.11)."""

from __future__ import annotations

import csv
from collections import Counter, defaultdict
from collections.abc import Iterable, Mapping
from pathlib import Path
from typing import Any

import pytest

DEV_SNAPSHOTS_PATH = Path("data/processed/over_snapshots_dev.csv")

REQUIRED_COLUMNS = (
    "match_id",
    "match_date",
    "season",
    "batting_team",
    "bowling_team",
    "venue",
    "overs_completed",
    "current_score",
    "wickets_lost",
    "batter_a",
    "runs_a",
    "balls_a",
    "batter_b",
    "runs_b",
    "balls_b",
    "last_5_runs",
    "last_5_wickets",
    "final_score",
    "remaining_runs",
)


def inspect_dev_snapshots(rows: Iterable[Mapping[str, Any]]) -> list[str]:
    """Return a list of data quality issues found in development snapshots."""
    row_list = list(rows)
    if not row_list:
        return ["Dataset is empty"]

    issues: list[str] = []
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in row_list[0]]
    if missing_cols:
        issues.append(f"Missing required columns: {missing_cols}")
        return issues

    seen_keys: Counter[tuple[str, int]] = Counter()
    by_match: dict[str, list[int]] = defaultdict(list)

    for idx, row in enumerate(row_list):
        season = str(row.get("season", "")).strip()
        if season == "2026":
            issues.append(f"Row {idx}: held-out season 2026 found in development data")

        for col in REQUIRED_COLUMNS:
            val = row.get(col)
            if val is None or str(val).strip() == "":
                issues.append(f"Row {idx}: missing value for '{col}'")

        match_id = str(row["match_id"]).strip()
        overs = int(row["overs_completed"])
        score = int(row["current_score"])
        wickets = int(row["wickets_lost"])
        last_5_runs = int(row["last_5_runs"])
        last_5_wickets = int(row["last_5_wickets"])
        final_score = int(row["final_score"])
        remaining_runs = int(row["remaining_runs"])

        seen_keys[(match_id, overs)] += 1
        by_match[match_id].append(overs)

        if overs < 1 or overs > 19:
            issues.append(f"{match_id} over {overs}: overs_completed out of range 1..19")
        if wickets < 0 or wickets > 9:
            issues.append(f"{match_id} over {overs}: wickets_lost out of range 0..9")
        if remaining_runs != final_score - score or remaining_runs < 0:
            issues.append(
                f"{match_id} over {overs}: inconsistent target "
                f"(final={final_score}, score={score}, remaining={remaining_runs})"
            )
        if last_5_runs < 0 or last_5_runs > score:
            issues.append(f"{match_id} over {overs}: invalid last_5_runs={last_5_runs}")
        if last_5_wickets < 0 or last_5_wickets > wickets:
            issues.append(f"{match_id} over {overs}: invalid last_5_wickets={last_5_wickets}")
        if row["batting_team"] == row["bowling_team"]:
            issues.append(f"{match_id} over {overs}: identical batting and bowling team")

    duplicates = sorted(k for k, count in seen_keys.items() if count > 1)
    if duplicates:
        issues.append(f"Duplicate (match_id, overs_completed) keys: {duplicates[:5]}")

    for match_id, overs_list in by_match.items():
        sorted_overs = sorted(overs_list)
        expected = list(range(1, len(sorted_overs) + 1))
        if sorted_overs != expected:
            issues.append(f"{match_id}: non-contiguous or invalid over sequence {sorted_overs}")

    return issues


def _valid_row(**overrides: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "match_id": "m1",
        "match_date": "2023-04-01",
        "season": "2023",
        "batting_team": "Chennai Super Kings",
        "bowling_team": "Gujarat Titans",
        "venue": "Narendra Modi Stadium, Ahmedabad",
        "overs_completed": 1,
        "current_score": 10,
        "wickets_lost": 0,
        "batter_a": "Batter A",
        "runs_a": 6,
        "balls_a": 4,
        "batter_b": "Batter B",
        "runs_b": 4,
        "balls_b": 2,
        "last_5_runs": 10,
        "last_5_wickets": 0,
        "final_score": 180,
        "remaining_runs": 170,
    }
    base.update(overrides)
    return base


def test_inspect_dev_snapshots_passes_valid_rows() -> None:
    rows = [
        _valid_row(overs_completed=1, current_score=10, last_5_runs=10, remaining_runs=170),
        _valid_row(overs_completed=2, current_score=22, last_5_runs=22, remaining_runs=158),
    ]
    assert inspect_dev_snapshots(rows) == []


def test_inspect_dev_snapshots_flags_duplicates_gaps_missing_and_2026() -> None:
    rows = [
        _valid_row(overs_completed=1, season="2026"),
        _valid_row(overs_completed=1),
        _valid_row(overs_completed=3, venue=""),
    ]
    issues = inspect_dev_snapshots(rows)
    assert any("2026" in msg for msg in issues)
    assert any("Duplicate" in msg for msg in issues)
    assert any("missing value" in msg for msg in issues)
    assert any("non-contiguous" in msg for msg in issues)


@pytest.mark.skipif(
    not DEV_SNAPSHOTS_PATH.is_file(),
    reason="data/processed/over_snapshots_dev.csv is gitignored and not built in CI",
)
def test_real_dev_snapshots_pass_quality_checks() -> None:
    with DEV_SNAPSHOTS_PATH.open("r", encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    assert len(rows) > 0
    assert inspect_dev_snapshots(rows) == []
