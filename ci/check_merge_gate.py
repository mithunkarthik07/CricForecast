"""Strict merge-gate validation before merging into ``main`` (and on ``main`` push).

Verifies:
- No generated datasets, model binaries, or secret files are tracked in Git.
- Both raw Cricsheet archives exist and match their exact expected SHA-256 digests.
- Exact match counts (1,243 full; 293 filtered: 2023=74, 2024=71, 2025=74, 2026=74).
- Required repository governance/documentation files exist and are non-empty.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import zipfile
from collections import Counter
from collections.abc import Iterable
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

EXPECTED_ARCHIVES = {
    "data/raw/ipl_json.zip": (
        "46FF2F5E41147510A55502E52EA8761B216A319974CAD907D6FF2D8C2D4BE495"
    ),
    "data/raw/ipl_2023_2026.zip": (
        "529542E9E7373AC2AB6652CBA33A54D0ADC8B8C13B8D83B1A200760FF293976C"
    ),
}

EXPECTED_FULL_COUNT = 1243
EXPECTED_FILTERED_COUNTS = {
    "2023": 74,
    "2024": 71,
    "2025": 74,
    "2026": 74,
}

REQUIRED_NONEMPTY_FILES = (
    "WORKFLOW.md",
    "README.md",
    "requirements.txt",
    "scripts/filter_dataset.py",
    "ci/check_archive.py",
    "ci/check_merge_gate.py",
    "docs/data.md",
    "docs/schema.md",
    "docs/features.md",
)

FORBIDDEN_PREFIXES = (
    "data/processed/",
    "data/interim/",
    "secrets/",
)

FORBIDDEN_SUFFIXES = (
    ".pkl",
    ".joblib",
    ".pickle",
    ".ubj",
    ".h5",
    ".onnx",
    ".parquet",
    ".pem",
    ".key",
)


def sha256_file(path: Path) -> str:
    """Return uppercase SHA-256 hex digest of ``path``."""
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def find_forbidden_tracked_files(tracked_paths: Iterable[str]) -> list[str]:
    """Return tracked file paths that violate repository tracking rules."""
    violations: list[str] = []
    for raw_path in tracked_paths:
        norm = raw_path.replace("\\", "/").strip()
        if not norm:
            continue
        name = Path(norm).name
        if any(norm.startswith(prefix) for prefix in FORBIDDEN_PREFIXES):
            violations.append(f"Forbidden generated/secret path tracked: {norm}")
            continue
        if any(norm.lower().endswith(suffix) for suffix in FORBIDDEN_SUFFIXES):
            violations.append(f"Forbidden artifact/key suffix tracked: {norm}")
            continue
        if (name == ".env" or name.startswith(".env.")) and name != ".env.example":
            violations.append(f"Forbidden environment secret file tracked: {norm}")
    return violations


def list_tracked_files(repo_root: Path = ROOT_DIR) -> list[str]:
    """Return paths currently tracked by Git in ``repo_root``."""
    result = subprocess.run(
        ["git", "ls-files"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.splitlines()


def check_exact_archive_state(repo_root: Path = ROOT_DIR) -> list[str]:
    """Verify exact SHA-256 digests and exact season counts of both raw ZIPs."""
    errors: list[str] = []
    for rel_path, expected_sha in EXPECTED_ARCHIVES.items():
        full_path = repo_root / rel_path
        if not full_path.is_file():
            errors.append(f"Missing required archive: {rel_path}")
            continue
        actual_sha = sha256_file(full_path)
        if actual_sha != expected_sha:
            errors.append(
                f"Archive SHA-256 mismatch for {rel_path}: "
                f"expected {expected_sha}, got {actual_sha}"
            )

    full_zip = repo_root / "data/raw/ipl_json.zip"
    if full_zip.is_file():
        with zipfile.ZipFile(full_zip, "r") as zf:
            full_json_count = sum(1 for n in zf.namelist() if n.endswith(".json"))
        if full_json_count != EXPECTED_FULL_COUNT:
            errors.append(
                f"Full archive count mismatch: expected {EXPECTED_FULL_COUNT}, "
                f"got {full_json_count}"
            )

    filtered_zip = repo_root / "data/raw/ipl_2023_2026.zip"
    if filtered_zip.is_file():
        season_counts: Counter[str] = Counter()
        with zipfile.ZipFile(filtered_zip, "r") as zf:
            for name in zf.namelist():
                if not name.endswith(".json"):
                    continue
                info = json.loads(zf.read(name).decode("utf-8")).get("info", {})
                season_counts[str(info.get("season", "")).strip()] += 1
        for season, expected_count in EXPECTED_FILTERED_COUNTS.items():
            actual_count = season_counts[season]
            if actual_count != expected_count:
                errors.append(
                    f"Filtered season {season} count mismatch: "
                    f"expected {expected_count}, got {actual_count}"
                )
        extra_seasons = sorted(s for s in season_counts if s not in EXPECTED_FILTERED_COUNTS)
        if extra_seasons:
            errors.append(f"Unexpected seasons in filtered archive: {extra_seasons}")

    return errors


def run_merge_gate(repo_root: Path = ROOT_DIR) -> list[str]:
    """Run all merge-gate checks and return a list of error messages."""
    errors: list[str] = []

    for rel_path in REQUIRED_NONEMPTY_FILES:
        file_path = repo_root / rel_path
        if not file_path.is_file() or file_path.stat().st_size == 0:
            errors.append(f"Missing or empty required project file: {rel_path}")

    tracked = list_tracked_files(repo_root)
    errors.extend(find_forbidden_tracked_files(tracked))
    errors.extend(check_exact_archive_state(repo_root))
    return errors


def main() -> int:
    errors = run_merge_gate()
    if errors:
        print("Merge gate FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(
        "Merge gate PASSED: raw archives verified (SHA-256 + exact counts), "
        "no forbidden tracked artifacts, required docs/scripts present."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
