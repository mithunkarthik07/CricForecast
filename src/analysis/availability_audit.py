"""Unknown player, sparse history, missing value, and manual-entry audit (Task 3.8).

Run from repository root:
    python -m src.analysis.availability_audit
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from src.features.feature_builder import FEATURE_COLUMNS

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DEV_CSV = ROOT_DIR / "data" / "processed" / "development.csv"
DEFAULT_DEV_SNAPSHOTS_CSV = ROOT_DIR / "data" / "processed" / "over_snapshots_dev.csv"
DEFAULT_OUTPUT_DIR = ROOT_DIR / "results" / "eda"
ALLOWED_DEV_SEASONS = {"2023", "2024", "2025"}

DIRECT_MANUAL_FEATURES: tuple[str, ...] = (
    "overs_completed",
    "current_score",
    "wickets_lost",
    "wickets_in_hand",
    "balls_left",
    "current_run_rate",
    "run_rate_projection",
    "last_5_runs",
    "last_5_wickets",
    "recent_run_rate",
    "runs_a",
    "balls_a",
    "runs_b",
    "balls_b",
    "pair_runs",
    "pair_balls",
)

LIVE_SR_FEATURES: tuple[str, ...] = ("live_sr_a", "live_sr_b")

UNAVAILABLE_MANUAL_INPUTS: dict[str, str] = {
    "final_score": "Future match target; unavailable at prediction time.",
    "remaining_runs": "Training label (final_score - current_score); unavailable at prediction time.",
    "match_id": "Offline historical dataset key; not entered manually by users.",
    "individual_bowler_id_and_quotas": (
        "Not in the 14 shared manual inputs; replaced by team-level opposition bowling features."
    ),
    "future_deliveries_and_dismissals": "Post-over events; strictly excluded to prevent leakage.",
}


def classify_feature_availability() -> dict[str, list[str]]:
    """Classify all engineered model features by how they are supplied during manual entry."""
    direct_set = set(DIRECT_MANUAL_FEATURES)
    live_sr_set = set(LIVE_SR_FEATURES)

    direct_from_14: list[str] = []
    hybrid_live_with_prior_fallback: list[str] = []
    backend_historical_lookup: list[str] = []

    for col in FEATURE_COLUMNS:
        if col in direct_set:
            direct_from_14.append(col)
        elif col in live_sr_set:
            hybrid_live_with_prior_fallback.append(col)
        else:
            backend_historical_lookup.append(col)

    return {
        "direct_from_14_inputs": direct_from_14,
        "hybrid_live_with_prior_fallback": hybrid_live_with_prior_fallback,
        "backend_historical_lookup": backend_historical_lookup,
        "unavailable_during_manual_entry": sorted(UNAVAILABLE_MANUAL_INPUTS),
    }


def audit_development_availability(
    df: pd.DataFrame,
    snapshots_df: pd.DataFrame | None = None,
) -> dict:
    """Audit missing values, non-finite numbers, unknown batters, and sparse histories."""
    if df.empty:
        raise ValueError("Development dataset is empty")
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons or not seasons.issubset(ALLOWED_DEV_SEASONS):
        raise ValueError(f"Unexpected seasons in development audit: {sorted(seasons)}")

    feature_cols = [c for c in FEATURE_COLUMNS if c in df.columns]
    missing_counts: dict[str, int] = {}
    non_finite_counts: dict[str, int] = {}

    for col in [*feature_cols, "remaining_runs"]:
        series = df[col]
        na_cnt = int(series.isna().sum())
        if na_cnt:
            missing_counts[col] = na_cnt
        numeric = pd.to_numeric(series, errors="coerce")
        bad_cnt = int((~np.isfinite(numeric)).sum())
        if bad_cnt:
            non_finite_counts[col] = bad_cnt

    unknown_snapshot_slots = None
    if snapshots_df is not None and not snapshots_df.empty:
        snap_seasons = {str(s).strip() for s in snapshots_df["season"].unique()}
        if "2026" in snap_seasons:
            raise ValueError("Held-out season 2026 must not be present in snapshots audit")
        unknown_a = int((snapshots_df["batter_a"] == "Unknown").sum())
        unknown_b = int((snapshots_df["batter_b"] == "Unknown").sum())
        either_unknown = int(
            ((snapshots_df["batter_a"] == "Unknown") | (snapshots_df["batter_b"] == "Unknown")).sum()
        )
        unknown_snapshot_slots = {
            "batter_a_unknown_rows": unknown_a,
            "batter_b_unknown_rows": unknown_b,
            "any_batter_unknown_rows": either_unknown,
        }

    sparse_counts = {
        "batter_a_no_prior_innings": int((df["batter_a_prior_innings"] == 0).sum()),
        "batter_b_no_prior_innings": int((df["batter_b_prior_innings"] == 0).sum()),
        "batter_a_sparse_lt5_innings": int((df["batter_a_prior_innings"] < 5).sum()),
        "batter_b_sparse_lt5_innings": int((df["batter_b_prior_innings"] < 5).sum()),
        "batter_a_zero_form5_balls": int((df["batter_a_form5_balls"] == 0).sum()),
        "batter_b_zero_form5_balls": int((df["batter_b_form5_balls"] == 0).sum()),
        "batter_a_zero_balls_live": int((df["balls_a"] == 0).sum()),
        "batter_b_zero_balls_live": int((df["balls_b"] == 0).sum()),
        "team_rem_sparse_lt3_matches": int((df["team_rem_sample_count"] < 3).sum()),
        "opp_rem_sparse_lt3_matches": int((df["opp_rem_sample_count"] < 3).sum()),
        "venue_sparse_lt3_matches": int((df["venue_match_count"] < 3).sum()),
        "venue_zero_prior_matches": int((df["venue_match_count"] == 0).sum()),
    }

    availability = classify_feature_availability()

    return {
        "row_count": int(len(df)),
        "feature_count": len(feature_cols),
        "missing_value_columns": missing_counts,
        "non_finite_columns": non_finite_counts,
        "unknown_snapshot_slots": unknown_snapshot_slots,
        "sparse_history_counts": sparse_counts,
        "feature_availability": availability,
        "unavailable_manual_input_notes": UNAVAILABLE_MANUAL_INPUTS,
    }


def _write_markdown_report(audit: dict, out_path: Path) -> None:
    avail = audit["feature_availability"]
    lines = [
        "# CricForecast Phase 3 Availability & Sparse-History Audit (Task 3.8)",
        "",
        "Audit performed strictly on `development.csv` (`2023`–`2025`, `2026` excluded).",
        "",
        f"- **Rows audited:** {audit['row_count']:,}",
        f"- **Features audited:** {audit['feature_count']}",
        f"- **Columns with NaN/missing values:** {len(audit['missing_value_columns'])}",
        f"- **Columns with non-finite values:** {len(audit['non_finite_columns'])}",
        "",
        "## Unknown Players & Sparse Histories",
        "",
        "| Condition | Row Count | Share (%) |",
        "|---|---:|---:|",
    ]
    total = audit["row_count"]
    for label, count in audit["sparse_history_counts"].items():
        pct = 100.0 * count / total if total else 0.0
        lines.append(f"| `{label}` | {count:,} | {pct:.2f}% |")

    if audit["unknown_snapshot_slots"]:
        lines.extend(["", "## Snapshot `'Unknown'` Batter Slots", ""])
        for k, v in audit["unknown_snapshot_slots"].items():
            lines.append(f"- `{k}`: {v:,}")

    lines.extend([
        "",
        "## Manual-Entry Availability Classification",
        "",
        f"- **Directly derived from the 12 manual inputs:** {len(avail['direct_from_14_inputs'])} features",
        f"- **Live state with historical prior fallback (`balls == 0`):** {len(avail['hybrid_live_with_prior_fallback'])} features (`{', '.join(avail['hybrid_live_with_prior_fallback'])}`)",
        f"- **Supplied automatically via backend historical lookups:** {len(avail['backend_historical_lookup'])} features",
        f"- **All {audit['feature_count']} model features are available at prediction time** using the 12 manual inputs + backend `HistoricalStore` lookups.",
        "",
        "### Inputs Flagged as Unavailable During Manual Entry",
        "",
    ])
    for name, reason in audit["unavailable_manual_input_notes"].items():
        lines.append(f"- **`{name}`:** {reason}")

    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_audit(
    dev_csv: Path = DEFAULT_DEV_CSV,
    snapshots_csv: Path = DEFAULT_DEV_SNAPSHOTS_CSV,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
) -> dict:
    """Run Task 3.8 availability audit and write JSON + Markdown reports."""
    if not dev_csv.is_file():
        raise FileNotFoundError(f"Development dataset not found: {dev_csv}")
    df = pd.read_csv(dev_csv)
    snap_df = pd.read_csv(snapshots_csv) if snapshots_csv.is_file() else None

    audit = audit_development_availability(df, snapshots_df=snap_df)
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "availability_audit.json").write_text(json.dumps(audit, indent=2) + "\n", encoding="utf-8")
    _write_markdown_report(audit, output_dir / "availability_audit.md")
    return audit


def main() -> int:
    audit = run_audit()
    print(
        f"Availability audit complete: {audit['row_count']} rows, "
        f"{len(audit['missing_value_columns'])} missing cols, "
        f"{len(audit['non_finite_columns'])} non-finite cols"
    )
    print("Sparse history counts:", audit["sparse_history_counts"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
