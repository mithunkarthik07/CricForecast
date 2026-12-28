"""Chronological train/validation/test split helpers (Task 2.9).

Splits records strictly by season and match ID so that future seasons never
leak into training folds and 2026 remains reserved for final held-out testing.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from typing import Any

DEVELOPMENT_SEASONS = ("2023", "2024", "2025")
TEST_SEASON = "2026"
ALL_MODEL_SEASONS = ("2023", "2024", "2025", "2026")


@dataclass(frozen=True)
class SeasonSplit:
    """One chronological train/evaluation split by season."""

    name: str
    train_seasons: tuple[str, ...]
    eval_seasons: tuple[str, ...]
    train_rows: tuple[Mapping[str, Any], ...]
    eval_rows: tuple[Mapping[str, Any], ...]


def _normalize_season(value: Any) -> str:
    season = str(value).strip()
    if not season:
        raise ValueError("Row is missing a valid 'season' value")
    return season


def _match_id(row: Mapping[str, Any]) -> str:
    raw = row.get("match_id")
    if raw is None or not str(raw).strip():
        raise ValueError("Row is missing a valid 'match_id' value")
    return str(raw).strip()


def validate_no_match_overlap(
    train_rows: Iterable[Mapping[str, Any]],
    eval_rows: Iterable[Mapping[str, Any]],
) -> None:
    """Raise ValueError if any match_id appears in both train and eval rows."""
    train_ids = {_match_id(r) for r in train_rows}
    eval_ids = {_match_id(r) for r in eval_rows}
    overlap = sorted(train_ids & eval_ids)
    if overlap:
        raise ValueError(f"Overlapping match_id(s) across train and eval: {overlap}")


def _sort_chronologically(rows: Iterable[Mapping[str, Any]]) -> tuple[Mapping[str, Any], ...]:
    return tuple(
        sorted(
            rows,
            key=lambda r: (
                _normalize_season(r.get("season")),
                str(r.get("match_date", "")),
                _match_id(r),
                int(r.get("overs_completed", 0)),
            ),
        )
    )


def split_development_and_test(
    rows: Iterable[Mapping[str, Any]],
    *,
    development_seasons: tuple[str, ...] = DEVELOPMENT_SEASONS,
    test_season: str = TEST_SEASON,
) -> SeasonSplit:
    """Split rows into development (2023-2025) and sealed final test (2026)."""
    dev_set = set(development_seasons)
    dev_rows: list[Mapping[str, Any]] = []
    test_rows: list[Mapping[str, Any]] = []

    for row in rows:
        season = _normalize_season(row.get("season"))
        if season in dev_set:
            dev_rows.append(row)
        elif season == test_season:
            test_rows.append(row)

    validate_no_match_overlap(dev_rows, test_rows)
    return SeasonSplit(
        name="final_test_2026",
        train_seasons=development_seasons,
        eval_seasons=(test_season,),
        train_rows=_sort_chronologically(dev_rows),
        eval_rows=_sort_chronologically(test_rows),
    )


def build_validation_splits(
    rows: Iterable[Mapping[str, Any]],
) -> tuple[SeasonSplit, SeasonSplit]:
    """Build the two chronological validation folds on 2023-2025 only.

    - Validation A: fit on 2023, evaluate on 2024
    - Validation B: fit on 2023-2024, evaluate on 2025
    """
    all_rows = list(rows)
    fold_specs = (
        ("validation_a_2024", ("2023",), ("2024",)),
        ("validation_b_2025", ("2023", "2024"), ("2025",)),
    )
    splits: list[SeasonSplit] = []

    for name, train_seasons, eval_seasons in fold_specs:
        train_set = set(train_seasons)
        eval_set = set(eval_seasons)
        train_rows = [r for r in all_rows if _normalize_season(r.get("season")) in train_set]
        eval_rows = [r for r in all_rows if _normalize_season(r.get("season")) in eval_set]
        validate_no_match_overlap(train_rows, eval_rows)
        splits.append(
            SeasonSplit(
                name=name,
                train_seasons=train_seasons,
                eval_seasons=eval_seasons,
                train_rows=_sort_chronologically(train_rows),
                eval_rows=_sort_chronologically(eval_rows),
            )
        )

    return splits[0], splits[1]
