"""CI archive integrity check for CricForecast raw Cricsheet ZIPs.

Verifies both ``data/raw/ipl_json.zip`` and ``data/raw/ipl_2023_2026.zip``:
- Archives exist, open cleanly, and pass ``zipfile.ZipFile.testzip()``.
- ``LICENSE.txt`` is present in both archives and matches between them.
- Every JSON entry is valid UTF-8 JSON with unique match IDs and required
  metadata (``info.season``, ``info.dates``, ``info.teams``, ``info.venue``,
  and ``innings``).
- Project seasons (2023-2026) are present in the filtered archive with no
  out-of-range seasons.
- Match IDs in ``ipl_2023_2026.zip`` exactly match the 2023-2026 match IDs in
  ``ipl_json.zip`` (reporting any missing or extra IDs).
"""

from __future__ import annotations

import json
import sys
import zipfile
from collections import Counter
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
FULL_ZIP = ROOT_DIR / "data" / "raw" / "ipl_json.zip"
FILTERED_ZIP = ROOT_DIR / "data" / "raw" / "ipl_2023_2026.zip"
PROJECT_SEASONS = ("2023", "2024", "2025", "2026")


def inspect_archive(zip_path: Path, label: str) -> dict:
    """Validate a single Cricsheet ZIP archive and return summary metadata."""
    errors: list[str] = []

    if not zip_path.is_file():
        return {"errors": [f"[{label}] Missing archive: {zip_path}"]}

    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            bad_entry = zf.testzip()
            if bad_entry is not None:
                errors.append(f"[{label}] Corrupt ZIP entry: {bad_entry}")

            names = zf.namelist()
            if "LICENSE.txt" not in names:
                errors.append(f"[{label}] Missing LICENSE.txt")
                license_bytes = b""
            else:
                license_bytes = zf.read("LICENSE.txt")
                if not license_bytes.strip():
                    errors.append(f"[{label}] Empty LICENSE.txt")

            json_names = [n for n in names if n.endswith(".json")]
            if not json_names:
                errors.append(f"[{label}] No JSON match files found")

            seen_filenames: set[str] = set()
            seen_ids: set[str] = set()
            season_counts: Counter[str] = Counter()
            project_ids: set[str] = set()

            for name in json_names:
                if name in seen_filenames:
                    errors.append(f"[{label}] Duplicate ZIP filename: {name}")
                seen_filenames.add(name)

                match_id = Path(name).stem
                if match_id in seen_ids:
                    errors.append(f"[{label}] Duplicate match ID: {match_id}")
                seen_ids.add(match_id)

                try:
                    data = json.loads(zf.read(name).decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                    errors.append(f"[{label}] Unreadable JSON {name}: {exc}")
                    continue

                if not isinstance(data, dict):
                    errors.append(f"[{label}] JSON root is not an object in {name}")
                    continue

                info = data.get("info")
                if not isinstance(info, dict):
                    errors.append(f"[{label}] Missing 'info' object in {name}")
                    continue

                season = str(info.get("season", "")).strip()
                dates = info.get("dates")
                teams = info.get("teams")
                venue = str(info.get("venue", "")).strip()
                innings = data.get("innings")

                if not season:
                    errors.append(f"[{label}] Missing info.season in {name}")
                if not isinstance(dates, list) or not dates or not str(dates[0]).strip():
                    errors.append(f"[{label}] Missing info.dates in {name}")
                if not isinstance(teams, list) or len(teams) < 2:
                    errors.append(f"[{label}] Missing or incomplete info.teams in {name}")
                if not venue:
                    errors.append(f"[{label}] Missing info.venue in {name}")
                if not isinstance(innings, list):
                    errors.append(f"[{label}] Missing 'innings' list in {name}")

                season_counts[season] += 1
                if season in PROJECT_SEASONS:
                    project_ids.add(match_id)

            return {
                "errors": errors,
                "license_bytes": license_bytes,
                "all_ids": seen_ids,
                "project_ids": project_ids,
                "season_counts": season_counts,
                "json_count": len(json_names),
            }
    except zipfile.BadZipFile as exc:
        return {"errors": [f"[{label}] Invalid ZIP file ({zip_path}): {exc}"]}


def check_archives(full_zip: Path = FULL_ZIP, filtered_zip: Path = FILTERED_ZIP) -> list[str]:
    """Run all archive checks and return a list of error messages."""
    full_res = inspect_archive(full_zip, "full")
    filtered_res = inspect_archive(filtered_zip, "filtered")

    errors = list(full_res["errors"]) + list(filtered_res["errors"])
    if full_res.get("json_count") is None or filtered_res.get("json_count") is None:
        return errors

    if (
        full_res["license_bytes"]
        and filtered_res["license_bytes"]
        and full_res["license_bytes"] != filtered_res["license_bytes"]
    ):
        errors.append("LICENSE.txt differs between full and filtered archives")

    filtered_seasons = filtered_res["season_counts"]
    for season in PROJECT_SEASONS:
        if filtered_seasons[season] == 0:
            errors.append(f"[filtered] Missing project season {season}")

    unexpected_seasons = sorted(s for s in filtered_seasons if s not in PROJECT_SEASONS)
    if unexpected_seasons:
        errors.append(f"[filtered] Unexpected seasons present: {unexpected_seasons}")

    expected_ids = full_res["project_ids"]
    actual_ids = filtered_res["all_ids"]
    missing_ids = sorted(expected_ids - actual_ids)
    extra_ids = sorted(actual_ids - expected_ids)

    if missing_ids:
        sample = ", ".join(missing_ids[:10])
        errors.append(
            f"Filtered archive missing {len(missing_ids)} 2023-2026 match ID(s): {sample}"
        )
    if extra_ids:
        sample = ", ".join(extra_ids[:10])
        errors.append(
            f"Filtered archive has {len(extra_ids)} extra match ID(s): {sample}"
        )

    print(
        f"Full archive ({full_zip.name}): {full_res['json_count']} matches, "
        f"{len(expected_ids)} in 2023-2026"
    )
    print(
        f"Filtered archive ({filtered_zip.name}): {filtered_res['json_count']} matches "
        f"({', '.join(f'{s}={filtered_seasons[s]}' for s in PROJECT_SEASONS)})"
    )
    return errors


def main() -> int:
    errors = check_archives()
    if errors:
        print("Archive check FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print("Archive check PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
