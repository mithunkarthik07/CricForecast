"""End-to-end Phase 2 data pipeline (Tasks 2.1-2.7).

Run from repository root:
    python -m src.data.pipeline
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from dataclasses import asdict
from pathlib import Path

from src.data.delivery_parser import (
    compute_archive_metadata,
    parse_zip_deliveries,
    reconcile_archive_ids,
    write_deliveries_csv,
)
from src.data.snapshots import (
    build_over_snapshots,
    filter_development_snapshots,
    write_exclusions_csv,
    write_snapshots_csv,
)

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
FULL_ZIP = ROOT_DIR / "data" / "raw" / "ipl_json.zip"
FILTERED_ZIP = ROOT_DIR / "data" / "raw" / "ipl_2023_2026.zip"
PROCESSED_DIR = ROOT_DIR / "data" / "processed"


def run_pipeline(
    full_zip: Path = FULL_ZIP,
    filtered_zip: Path = FILTERED_ZIP,
    output_dir: Path = PROCESSED_DIR,
) -> dict:
    """Execute the full Phase 2 extraction, normalisation, and snapshot pipeline."""
    output_dir.mkdir(parents=True, exist_ok=True)

    full_meta = compute_archive_metadata(full_zip)
    filtered_meta = compute_archive_metadata(filtered_zip)

    all_deliveries, _ = parse_zip_deliveries(full_zip)
    write_deliveries_csv(all_deliveries, output_dir / "all_deliveries.csv")

    modern_deliveries, modern_ids = parse_zip_deliveries(filtered_zip)
    reconcile_archive_ids(modern_ids, filtered_zip)
    write_deliveries_csv(modern_deliveries, output_dir / "modern_ipl_deliveries.csv")

    snapshots, exclusions, unusual_overs = build_over_snapshots(modern_deliveries)
    dev_snapshots = filter_development_snapshots(snapshots)

    write_snapshots_csv(snapshots, output_dir / "over_snapshots.csv")
    write_snapshots_csv(dev_snapshots, output_dir / "over_snapshots_dev.csv")
    write_exclusions_csv(exclusions, output_dir / "exclusions.csv")

    exclusion_counts = Counter((e.season, e.reason) for e in exclusions)
    eligible_matches_by_season = Counter()
    seen_eligible: set[str] = set()
    for s in snapshots:
        mid = str(s["match_id"])
        if mid not in seen_eligible:
            seen_eligible.add(mid)
            eligible_matches_by_season[str(s["season"])] += 1

    manifest = {
        "full_archive": asdict(full_meta),
        "filtered_archive": asdict(filtered_meta),
        "all_deliveries_rows": len(all_deliveries),
        "modern_deliveries_rows": len(modern_deliveries),
        "eligible_matches_total": len(seen_eligible),
        "eligible_matches_by_season": dict(sorted(eligible_matches_by_season.items())),
        "excluded_matches_total": len(exclusions),
        "exclusions_by_season_and_reason": {
            f"{season}:{reason}": count
            for (season, reason), count in sorted(exclusion_counts.items())
        },
        "over_snapshots_rows": len(snapshots),
        "over_snapshots_dev_rows": len(dev_snapshots),
        "unusual_overs_count": len(unusual_overs),
        "unusual_overs": [asdict(u) for u in unusual_overs],
    }

    (output_dir / "archive_manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    return manifest


def main() -> int:
    manifest = run_pipeline()
    print(f"Full archive SHA-256: {manifest['full_archive']['sha256']}")
    print(
        f"  Matches: {manifest['full_archive']['match_count']} | "
        f"Dates: {manifest['full_archive']['min_date']}..{manifest['full_archive']['max_date']} | "
        f"Deliveries: {manifest['all_deliveries_rows']}"
    )
    print(f"Filtered archive SHA-256: {manifest['filtered_archive']['sha256']}")
    print(
        f"  Matches: {manifest['filtered_archive']['match_count']} | "
        f"Dates: {manifest['filtered_archive']['min_date']}..{manifest['filtered_archive']['max_date']} | "
        f"Deliveries: {manifest['modern_deliveries_rows']}"
    )
    print(
        f"Eligible matches: {manifest['eligible_matches_total']} "
        f"{manifest['eligible_matches_by_season']}"
    )
    print(
        f"Excluded matches: {manifest['excluded_matches_total']} "
        f"{manifest['exclusions_by_season_and_reason']}"
    )
    print(
        f"Snapshots: {manifest['over_snapshots_rows']} total "
        f"({manifest['over_snapshots_dev_rows']} dev 2023-2025)"
    )
    print(f"Unusual overs flagged: {manifest['unusual_overs_count']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
