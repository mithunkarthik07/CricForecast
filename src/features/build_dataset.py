"""Generate model_dataset.csv, development.csv, and test_2026.csv (Task 3.6).

Run from repository root after Phase 2 data generation:
    python -m src.features.build_dataset
"""

from __future__ import annotations

import csv
import sys
from pathlib import Path
from typing import Any

from src.features.feature_builder import OUTPUT_DATASET_COLUMNS, build_snapshot_features
from src.features.historical_store import HistoricalStore
from src.models.splits import split_development_and_test

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
PROCESSED_DIR = ROOT_DIR / "data" / "processed"
ALL_DELIVERIES_CSV = PROCESSED_DIR / "all_deliveries.csv"
OVER_SNAPSHOTS_CSV = PROCESSED_DIR / "over_snapshots.csv"


def _write_dataset_csv(rows: list[dict[str, Any]], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=OUTPUT_DATASET_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def build_feature_datasets(
    deliveries_csv: Path = ALL_DELIVERIES_CSV,
    snapshots_csv: Path = OVER_SNAPSHOTS_CSV,
    output_dir: Path = PROCESSED_DIR,
) -> dict[str, int]:
    """Build model_dataset.csv, development.csv, and test_2026.csv with integrity checks."""
    store = HistoricalStore.from_csv(deliveries_csv)

    with snapshots_csv.open("r", newline="", encoding="utf-8") as fh:
        snapshots = list(csv.DictReader(fh))

    model_rows: list[dict[str, Any]] = []
    seen_keys: set[tuple[str, int]] = set()

    for snap in snapshots:
        match_id = str(snap["match_id"])
        overs_completed = int(snap["overs_completed"])
        key = (match_id, overs_completed)
        if key in seen_keys:
            raise ValueError(f"Duplicate snapshot key detected: {key}")
        seen_keys.add(key)

        remaining_runs = int(snap["remaining_runs"])
        if remaining_runs < 0:
            raise ValueError(f"Negative remaining_runs ({remaining_runs}) for key {key}")

        feats = build_snapshot_features(snap, store, cutoff_date=str(snap["match_date"]))
        row: dict[str, Any] = {
            "match_id": match_id,
            "match_date": str(snap["match_date"]),
            "season": str(snap["season"]),
            "batting_team": str(snap["batting_team"]),
            "bowling_team": str(snap["bowling_team"]),
            "venue": str(snap["venue"]),
            **feats,
            "remaining_runs": remaining_runs,
        }
        model_rows.append(row)

    if len(model_rows) != len(snapshots):
        raise RuntimeError(
            f"Row count mismatch: model_rows={len(model_rows)} != snapshots={len(snapshots)}"
        )

    split = split_development_and_test(model_rows)
    dev_rows = list(split.train_rows)
    test_rows = list(split.eval_rows)

    _write_dataset_csv(model_rows, output_dir / "model_dataset.csv")
    _write_dataset_csv(dev_rows, output_dir / "development.csv")
    _write_dataset_csv(test_rows, output_dir / "test_2026.csv")

    return {
        "snapshots_rows": len(snapshots),
        "model_dataset_rows": len(model_rows),
        "development_rows": len(dev_rows),
        "test_2026_rows": len(test_rows),
        "feature_count": len(OUTPUT_DATASET_COLUMNS) - 7,
    }


def main() -> int:
    stats = build_feature_datasets()
    print(f"model_dataset.csv: {stats['model_dataset_rows']} rows ({stats['feature_count']} features)")
    print(f"development.csv:   {stats['development_rows']} rows (2023-2025)")
    print(f"test_2026.csv:     {stats['test_2026_rows']} rows (2026 held-out)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
