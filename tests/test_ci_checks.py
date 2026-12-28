"""Unit tests for CI merge-gate and archive validation helpers."""

from __future__ import annotations

from ci.check_merge_gate import find_forbidden_tracked_files, run_merge_gate


def test_find_forbidden_tracked_files_flags_violations() -> None:
    sample_tracked = [
        "data/raw/ipl_json.zip",
        "data/raw/ipl_2023_2026.zip",
        ".env.example",
        "data/processed/over_snapshots.csv",
        "models/xgb.pkl",
        ".env",
        ".env.production",
        "secrets/render_token.txt",
        "certs/server.key",
    ]
    violations = find_forbidden_tracked_files(sample_tracked)
    assert len(violations) == 6
    assert any("data/processed/over_snapshots.csv" in v for v in violations)
    assert any("models/xgb.pkl" in v for v in violations)
    assert any(".env" in v for v in violations)
    assert any(".env.production" in v for v in violations)
    assert any("secrets/render_token.txt" in v for v in violations)
    assert any("certs/server.key" in v for v in violations)


def test_find_forbidden_tracked_files_allows_clean_repo_files() -> None:
    allowed = [
        "README.md",
        "WORKFLOW.md",
        ".env.example",
        "data/raw/ipl_json.zip",
        "data/raw/ipl_2023_2026.zip",
        "scripts/filter_dataset.py",
        "src/baseline.py",
    ]
    assert find_forbidden_tracked_files(allowed) == []


def test_run_merge_gate_passes_on_repository() -> None:
    assert run_merge_gate() == []
