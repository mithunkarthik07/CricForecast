"""Filter Cricsheet IPL JSON archive to retain seasons 2023-2026.

Reads `data/raw/ipl_json.zip` directly using Python's `zipfile` and `json`
standard library modules without modifying the original archive. Creates
`data/raw/ipl_2023_2026.zip` containing the original, unmodified JSON match
files for seasons 2023-2026, the original `LICENSE.txt`, and an updated
`README.txt` describing the filtered archive.
"""

from __future__ import annotations

import hashlib
import json
import sys
import zipfile
from collections import Counter
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCE_ZIP = ROOT_DIR / "data" / "raw" / "ipl_json.zip"
OUTPUT_ZIP = ROOT_DIR / "data" / "raw" / "ipl_2023_2026.zip"

TARGET_SEASONS = ("2023", "2024", "2025", "2026")
EXPECTED_COUNTS = {
    "2023": 74,
    "2024": 71,
    "2025": 74,
    "2026": 74,
}
EXPECTED_TOTAL = sum(EXPECTED_COUNTS.values())


def sha256_file(path: Path) -> str:
    """Compute SHA-256 digest of a file."""
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def build_readme(matches: list[dict], season_counts: Counter[str], source_total: int) -> str:
    """Generate an updated README.txt matching Cricsheet attribution and listing."""
    lines = [
        "CricForecast Filtered Dataset: IPL 2023-2026",
        "============================================",
        "",
        "This zip archive is a filtered subset of Cricsheet's Indian Premier League",
        "JSON archive (`ipl_json.zip`), created by `scripts/filter_dataset.py` without",
        "modifying the source archive or any individual match JSON file.",
        "",
        f"Source archive: ipl_json.zip ({source_total} total matches, 2008-2026)",
        f"Filtered archive: ipl_2023_2026.zip ({len(matches)} matches, 2023-2026)",
        "",
        "Season match counts:",
    ]
    for season in TARGET_SEASONS:
        lines.append(f"  - {season}: {season_counts[season]} matches")
    lines.append(f"  - Total: {len(matches)} matches")

    lines.extend([
        "",
        "Attribution and Licence:",
        "This data originates from Cricsheet (https://cricsheet.org/) and is",
        "distributed under the Open Data Commons Attribution License (ODC-By).",
        "The original unmodified LICENSE.txt from ipl_json.zip is included in this",
        "archive. JSON files use Cricsheet JSON format version 1.3.0",
        "(https://cricsheet.org/format/json/).",
        "",
        "Source downloads: https://cricsheet.org/downloads/ipl_json.zip",
        "",
        "The JSON match files are copied verbatim (both innings and all original",
        "metadata preserved) with no preprocessing or feature engineering applied.",
        "",
        "The matches contained in this zip archive are listed below in Cricsheet's",
        "format (date - team_type - match_type - gender - match_id - teams):",
        "",
    ])

    sorted_matches = sorted(
        matches,
        key=lambda m: (m["date"], int(m["match_id"]) if m["match_id"].isdigit() else m["match_id"]),
        reverse=True,
    )
    for m in sorted_matches:
        teams_str = " vs ".join(m["teams"])
        lines.append(
            f"{m['date']} - {m['team_type']} - {m['match_type']} - "
            f"{m['gender']} - {m['match_id']} - {teams_str}"
        )

    return "\n".join(lines) + "\n"


def filter_dataset(source_zip: Path = SOURCE_ZIP, output_zip: Path = OUTPUT_ZIP) -> dict:
    """Filter source archive to TARGET_SEASONS and write output_zip."""
    if not source_zip.is_file():
        raise FileNotFoundError(f"Source archive not found: {source_zip}")

    source_hash_before = sha256_file(source_zip)
    selected_entries: list[dict] = []
    source_counts: Counter[str] = Counter()
    target_set = set(TARGET_SEASONS)

    with zipfile.ZipFile(source_zip, "r") as z_in:
        names = z_in.namelist()
        json_names = sorted(n for n in names if n.endswith(".json"))

        if "LICENSE.txt" not in names:
            raise FileNotFoundError("LICENSE.txt not found in source archive")
        license_bytes = z_in.read("LICENSE.txt")

        source_digests: dict[str, str] = {}
        raw_payloads: dict[str, bytes] = {}

        for name in json_names:
            raw_bytes = z_in.read(name)
            data = json.loads(raw_bytes.decode("utf-8"))
            info = data.get("info", {})
            season = str(info.get("season", "")).strip()
            source_counts[season] += 1

            if season in target_set:
                match_id = Path(name).stem
                dates = info.get("dates") or [""]
                raw_payloads[name] = raw_bytes
                source_digests[name] = hashlib.sha256(raw_bytes).hexdigest()
                selected_entries.append({
                    "filename": name,
                    "match_id": match_id,
                    "season": season,
                    "date": str(dates[0]),
                    "team_type": str(info.get("team_type", "")),
                    "match_type": str(info.get("match_type", "")),
                    "gender": str(info.get("gender", "")),
                    "teams": info.get("teams", []),
                    "venue": str(info.get("venue", "")),
                    "innings_count": len(data.get("innings", [])),
                    "outcome": info.get("outcome", {}),
                })

        season_counts = Counter(entry["season"] for entry in selected_entries)
        readme_text = build_readme(selected_entries, season_counts, len(json_names))

        output_zip.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(output_zip, "w", compression=zipfile.ZIP_DEFLATED) as z_out:
            z_out.writestr("README.txt", readme_text.encode("utf-8"))
            z_out.writestr("LICENSE.txt", license_bytes)
            for name in sorted(raw_payloads):
                z_out.writestr(name, raw_payloads[name])

    source_hash_after = sha256_file(source_zip)
    if source_hash_before != source_hash_after:
        raise RuntimeError("Source archive SHA-256 changed unexpectedly!")

    validation = validate_archive(
        output_zip=output_zip,
        source_digests=source_digests,
        expected_license_bytes=license_bytes,
    )

    return {
        "source_total_matches": sum(source_counts.values()),
        "source_sha256": source_hash_after,
        "output_sha256": sha256_file(output_zip),
        "output_size_bytes": output_zip.stat().st_size,
        "season_counts": {s: season_counts[s] for s in TARGET_SEASONS},
        "total_selected": len(selected_entries),
        "selected_entries": selected_entries,
        "validation": validation,
    }


def validate_archive(
    output_zip: Path,
    source_digests: dict[str, str],
    expected_license_bytes: bytes,
) -> dict:
    """Validate filtered archive integrity, seasons, uniqueness, and readability."""
    errors: list[str] = []
    seen_filenames: set[str] = set()
    seen_match_ids: set[str] = set()
    seen_signatures: dict[tuple, str] = {}
    out_of_range: list[tuple[str, str]] = []
    unreadable: list[str] = []
    digest_mismatches: list[str] = []
    validated_counts: Counter[str] = Counter()
    innings_dist: Counter[int] = Counter()
    teams: set[str] = set()
    venues: set[str] = set()
    target_set = set(TARGET_SEASONS)

    with zipfile.ZipFile(output_zip, "r") as z_out:
        bad_zip_entry = z_out.testzip()
        if bad_zip_entry is not None:
            errors.append(f"Corrupt ZIP entry: {bad_zip_entry}")

        names = z_out.namelist()
        if "README.txt" not in names:
            errors.append("Missing README.txt in output archive")
        if "LICENSE.txt" not in names:
            errors.append("Missing LICENSE.txt in output archive")
        elif z_out.read("LICENSE.txt") != expected_license_bytes:
            errors.append("LICENSE.txt does not match source archive")

        json_names = [n for n in names if n.endswith(".json")]
        for name in json_names:
            if name in seen_filenames:
                errors.append(f"Duplicate filename in ZIP: {name}")
            seen_filenames.add(name)

            match_id = Path(name).stem
            if match_id in seen_match_ids:
                errors.append(f"Duplicate match ID: {match_id}")
            seen_match_ids.add(match_id)

            raw_bytes = z_out.read(name)
            if name in source_digests:
                if hashlib.sha256(raw_bytes).hexdigest() != source_digests[name]:
                    digest_mismatches.append(name)

            try:
                data = json.loads(raw_bytes.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                unreadable.append(f"{name}: {exc}")
                continue

            info = data.get("info", {})
            season = str(info.get("season", "")).strip()
            if season not in target_set:
                out_of_range.append((name, season))
            validated_counts[season] += 1

            innings_dist[len(data.get("innings", []))] += 1
            teams.update(info.get("teams", []))
            if info.get("venue"):
                venues.add(info["venue"])

            signature = (
                tuple(info.get("dates", [])),
                tuple(sorted(info.get("teams", []))),
                info.get("venue", ""),
                info.get("event", {}).get("match_number"),
            )
            if signature in seen_signatures:
                errors.append(
                    f"Potential duplicate match metadata: {name} and {seen_signatures[signature]}"
                )
            else:
                seen_signatures[signature] = name

    if out_of_range:
        errors.append(f"Out-of-range seasons found: {out_of_range}")
    if unreadable:
        errors.append(f"Unreadable JSON files: {unreadable}")
    if digest_mismatches:
        errors.append(f"Byte mismatch against source JSON: {digest_mismatches}")

    for season, expected in EXPECTED_COUNTS.items():
        actual = validated_counts[season]
        if actual != expected:
            errors.append(f"Count mismatch for season {season}: expected {expected}, got {actual}")

    if sum(validated_counts.values()) != EXPECTED_TOTAL:
        errors.append(
            f"Total match count mismatch: expected {EXPECTED_TOTAL}, got {sum(validated_counts.values())}"
        )

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "json_count": len(seen_filenames),
        "season_counts": {s: validated_counts[s] for s in TARGET_SEASONS},
        "out_of_range_count": len(out_of_range),
        "unreadable_count": len(unreadable),
        "digest_mismatch_count": len(digest_mismatches),
        "innings_distribution": dict(sorted(innings_dist.items())),
        "unique_teams": sorted(teams),
        "unique_venues": sorted(venues),
    }


def main() -> int:
    result = filter_dataset()
    val = result["validation"]

    print(f"Source archive: {SOURCE_ZIP}")
    print(f"Source matches: {result['source_total_matches']}")
    print(f"Source SHA-256 (unchanged): {result['source_sha256']}")
    print()
    print(f"Output archive: {OUTPUT_ZIP}")
    print(f"Output size: {result['output_size_bytes']:,} bytes")
    print(f"Output SHA-256: {result['output_sha256']}")
    print()
    print("Season counts:")
    for season in TARGET_SEASONS:
        actual = val["season_counts"][season]
        expected = EXPECTED_COUNTS[season]
        status = "OK" if actual == expected else "MISMATCH"
        print(f"  {season}: {actual} (expected {expected}) [{status}]")
    print(f"  Total: {val['json_count']} (expected {EXPECTED_TOTAL})")
    print()
    print(f"Innings distribution: {val['innings_distribution']}")
    print(f"Unique team names ({len(val['unique_teams'])}): {val['unique_teams']}")
    print(f"Unique venues ({len(val['unique_venues'])}): {len(val['unique_venues'])}")
    print(f"Out-of-range matches: {val['out_of_range_count']}")
    print(f"Unreadable JSON files: {val['unreadable_count']}")
    print(f"Byte-level mismatches vs source: {val['digest_mismatch_count']}")
    print(f"Validation status: {'PASS' if val['valid'] else 'FAIL'}")

    if not val["valid"]:
        print("Errors:")
        for err in val["errors"]:
            print(f"  - {err}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
