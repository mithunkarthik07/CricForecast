"""Unit tests for chronological season and match-ID splits (Task 2.9)."""

import pytest

from src.models.splits import (
    build_validation_splits,
    split_development_and_test,
    validate_no_match_overlap,
)


def _sample_rows() -> list[dict]:
    return [
        {"match_id": "m2026_1", "match_date": "2026-04-01", "season": "2026", "overs_completed": 10},
        {"match_id": "m2024_1", "match_date": "2024-04-02", "season": "2024", "overs_completed": 15},
        {"match_id": "m2023_2", "match_date": "2023-04-05", "season": "2023", "overs_completed": 6},
        {"match_id": "m2025_1", "match_date": "2025-03-30", "season": "2025", "overs_completed": 12},
        {"match_id": "m2023_1", "match_date": "2023-04-01", "season": "2023", "overs_completed": 10},
        {"match_id": "m2022_old", "match_date": "2022-05-01", "season": "2022", "overs_completed": 10},
    ]


def test_split_development_and_test_reserves_2026() -> None:
    split = split_development_and_test(_sample_rows())
    assert split.train_seasons == ("2023", "2024", "2025")
    assert split.eval_seasons == ("2026",)
    assert [r["match_id"] for r in split.train_rows] == [
        "m2023_1",
        "m2023_2",
        "m2024_1",
        "m2025_1",
    ]
    assert [r["match_id"] for r in split.eval_rows] == ["m2026_1"]


def test_build_validation_splits_excludes_2026_and_pre_2023() -> None:
    val_a, val_b = build_validation_splits(_sample_rows())

    assert val_a.name == "validation_a_2024"
    assert [r["match_id"] for r in val_a.train_rows] == ["m2023_1", "m2023_2"]
    assert [r["match_id"] for r in val_a.eval_rows] == ["m2024_1"]

    assert val_b.name == "validation_b_2025"
    assert [r["match_id"] for r in val_b.train_rows] == ["m2023_1", "m2023_2", "m2024_1"]
    assert [r["match_id"] for r in val_b.eval_rows] == ["m2025_1"]


def test_validate_no_match_overlap_raises_on_duplicate_match_id() -> None:
    train_rows = [{"match_id": "shared_1", "season": "2023"}]
    eval_rows = [{"match_id": "shared_1", "season": "2024"}]
    with pytest.raises(ValueError, match="Overlapping match_id"):
        validate_no_match_overlap(train_rows, eval_rows)


def test_missing_season_or_match_id_raises_value_error() -> None:
    with pytest.raises(ValueError, match="season"):
        split_development_and_test([{"match_id": "m1", "season": ""}])
    with pytest.raises(ValueError, match="match_id"):
        validate_no_match_overlap([{"match_id": "", "season": "2023"}], [])
