"""Compare feature groups using simple regression on validation folds (Task 3.9).

Evaluates strictly on development seasons (Validation A: 2023 -> 2024,
Validation B: 2023-2024 -> 2025). Never reads test_2026.csv.

Run from repository root:
    python -m src.analysis.feature_comparison
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from src.features.feature_builder import FEATURE_COLUMNS
from src.models.metrics import evaluate_predictions
from src.models.splits import build_validation_splits

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DEV_CSV = ROOT_DIR / "data" / "processed" / "development.csv"
DEFAULT_OUTPUT_DIR = ROOT_DIR / "results" / "eda"
ALLOWED_DEV_SEASONS = {"2023", "2024", "2025"}

MATCH_STATE_FEATURES: tuple[str, ...] = (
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
)

LIVE_BATTER_FEATURES: tuple[str, ...] = (
    "runs_a",
    "balls_a",
    "live_sr_a",
    "runs_b",
    "balls_b",
    "live_sr_b",
    "pair_runs",
    "pair_balls",
)

BATTER_HISTORY_FEATURES: tuple[str, ...] = tuple(
    col
    for col in FEATURE_COLUMNS
    if col == "pair_settled_count" or col.startswith(("batter_a_", "batter_b_", "pair_mean_", "partnership_"))
)

TEAM_OPPOSITION_FEATURES: tuple[str, ...] = (
    "team_rem_runs_avg",
    "team_rem_wickets_avg",
    "team_rem_sample_count",
    "team_post_wicket_rr",
    "team_cond_rem_rr",
    "team_recovery_ratio",
    "opp_rem_runs_conceded_avg",
    "opp_rem_wickets_avg",
    "opp_rem_economy",
    "opp_rem_sample_count",
)

VENUE_FEATURES: tuple[str, ...] = (
    "venue_first_innings_avg",
    "venue_rem_runs_avg",
    "venue_match_count",
    "venue_cond_rem_runs",
    "venue_rem_runs_std",
    "venue_recent_trend_total",
    "venue_cond_rem_rr",
    *(col for col in FEATURE_COLUMNS if col.startswith("inter_")),
)

FEATURE_GROUPS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("match_state", MATCH_STATE_FEATURES),
    ("match_state_plus_live_batters", MATCH_STATE_FEATURES + LIVE_BATTER_FEATURES),
    (
        "plus_batter_history_form",
        MATCH_STATE_FEATURES + LIVE_BATTER_FEATURES + BATTER_HISTORY_FEATURES,
    ),
    (
        "plus_team_opposition",
        MATCH_STATE_FEATURES
        + LIVE_BATTER_FEATURES
        + BATTER_HISTORY_FEATURES
        + TEAM_OPPOSITION_FEATURES,
    ),
    (
        "all_features_plus_venue",
        MATCH_STATE_FEATURES
        + LIVE_BATTER_FEATURES
        + BATTER_HISTORY_FEATURES
        + TEAM_OPPOSITION_FEATURES
        + VENUE_FEATURES,
    ),
)


def _evaluate_subset(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    if len(y_true) == 0:
        return {"mae": 0.0, "rmse": 0.0, "r2": 0.0, "rows": 0}
    metrics = evaluate_predictions(y_true.tolist(), y_pred.tolist())
    return {
        "mae": round(float(metrics["mae"]), 4),
        "rmse": round(float(metrics["rmse"]), 4),
        "r2": round(float(metrics["r2"]), 4),
        "rows": int(len(y_true)),
    }


def compare_feature_groups(df: pd.DataFrame) -> dict:
    """Compare progressive feature groups across Validation A and Validation B."""
    if df.empty:
        raise ValueError("Development dataset is empty")
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons or not seasons.issubset(ALLOWED_DEV_SEASONS):
        raise ValueError(f"Unexpected seasons in validation comparison: {sorted(seasons)}")

    records = df.to_dict(orient="records")
    val_a, val_b = build_validation_splits(records)
    folds = (val_a, val_b)

    group_results: list[dict] = []

    # 1. Run-rate projection baseline
    baseline_folds: dict[str, dict] = {}
    for fold in folds:
        eval_df = pd.DataFrame(list(fold.eval_rows))
        y_true = eval_df["remaining_runs"].astype(float).to_numpy()
        y_pred = np.maximum(
            0.0,
            eval_df["run_rate_projection"].astype(float).to_numpy()
            - eval_df["current_score"].astype(float).to_numpy(),
        )
        mask15 = eval_df["overs_completed"].astype(int).to_numpy() == 15
        baseline_folds[fold.name] = {
            "all_overs": _evaluate_subset(y_true, y_pred),
            "over_15": _evaluate_subset(y_true[mask15], y_pred[mask15]),
        }

    group_results.append({
        "group": "baseline_run_rate",
        "feature_count": 0,
        "folds": baseline_folds,
        "mean_all_overs_mae": round(
            float(np.mean([baseline_folds[f.name]["all_overs"]["mae"] for f in folds])), 4
        ),
        "mean_over_15_mae": round(
            float(np.mean([baseline_folds[f.name]["over_15"]["mae"] for f in folds])), 4
        ),
    })

    # 2. Progressive Ridge-regularised linear regression across feature groups
    for group_name, cols in FEATURE_GROUPS:
        fold_metrics: dict[str, dict] = {}
        for fold in folds:
            train_df = pd.DataFrame(list(fold.train_rows))
            eval_df = pd.DataFrame(list(fold.eval_rows))

            x_train = train_df[list(cols)].astype(float).to_numpy()
            y_train = train_df["remaining_runs"].astype(float).to_numpy()
            x_eval = eval_df[list(cols)].astype(float).to_numpy()
            y_eval = eval_df["remaining_runs"].astype(float).to_numpy()

            pipe = Pipeline([
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler()),
                ("regressor", Ridge(alpha=10.0)),
            ])
            pipe.fit(x_train, y_train)
            y_pred = np.maximum(0.0, pipe.predict(x_eval))

            mask15 = eval_df["overs_completed"].astype(int).to_numpy() == 15
            fold_metrics[fold.name] = {
                "all_overs": _evaluate_subset(y_eval, y_pred),
                "over_15": _evaluate_subset(y_eval[mask15], y_pred[mask15]),
            }

        group_results.append({
            "group": group_name,
            "feature_count": len(cols),
            "folds": fold_metrics,
            "mean_all_overs_mae": round(
                float(np.mean([fold_metrics[f.name]["all_overs"]["mae"] for f in folds])), 4
            ),
            "mean_over_15_mae": round(
                float(np.mean([fold_metrics[f.name]["over_15"]["mae"] for f in folds])), 4
            ),
        })

    best_all = min(group_results, key=lambda r: r["mean_all_overs_mae"])
    best_over15 = min(group_results, key=lambda r: r["mean_over_15_mae"])

    return {
        "validation_folds": {
            val_a.name: {"train_rows": len(val_a.train_rows), "eval_rows": len(val_a.eval_rows)},
            val_b.name: {"train_rows": len(val_b.train_rows), "eval_rows": len(val_b.eval_rows)},
        },
        "model": "Ridge(alpha=10.0) with median imputation & StandardScaler (2026 excluded)",
        "groups": group_results,
        "best_all_overs_group": best_all["group"],
        "best_over_15_group": best_over15["group"],
    }


def _plot_comparison(report: dict, out_path: Path) -> None:
    groups = [g["group"] for g in report["groups"]]
    mae_all = [g["mean_all_overs_mae"] for g in report["groups"]]
    mae_15 = [g["mean_over_15_mae"] for g in report["groups"]]

    x = np.arange(len(groups))
    width = 0.36

    fig, ax = plt.subplots(figsize=(11, 5.5))
    ax.bar(x - width / 2, mae_all, width, label="All Overs (Mean Val MAE)", color="#1f77b4")
    ax.bar(x + width / 2, mae_15, width, label="Over 15 (Mean Val MAE)", color="#ff7f0e")
    ax.set_xticks(x)
    ax.set_xticklabels(groups, rotation=20, ha="right")
    ax.set_ylabel("Validation MAE (Runs)")
    ax.set_title("Feature Group Comparison on Validation Folds (2024 & 2025; 2026 Sealed)")
    ax.legend()

    for idx, (v_all, v_15) in enumerate(zip(mae_all, mae_15)):
        ax.text(idx - width / 2, v_all + 0.25, f"{v_all:.2f}", ha="center", va="bottom", fontsize=8)
        ax.text(idx + width / 2, v_15 + 0.25, f"{v_15:.2f}", ha="center", va="bottom", fontsize=8)

    plt.tight_layout()
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def _write_markdown_report(report: dict, out_path: Path) -> None:
    lines = [
        "# CricForecast Phase 3 Feature Group Comparison (Task 3.9)",
        "",
        "Simple regression comparison evaluated strictly on chronological development validation folds",
        "(`Validation A: 2023 -> 2024` and `Validation B: 2023–2024 -> 2025`). Held-out `2026` data is untouched.",
        "",
        f"- **Model:** {report['model']}",
        f"- **Best group (all overs):** `{report['best_all_overs_group']}`",
        f"- **Best group (over 15):** `{report['best_over_15_group']}`",
        "",
        "| Feature Group | Features | Val A All MAE | Val B All MAE | Mean All MAE | Val A O15 MAE | Val B O15 MAE | Mean O15 MAE |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for g in report["groups"]:
        fa = g["folds"]["validation_a_2024"]
        fb = g["folds"]["validation_b_2025"]
        lines.append(
            f"| `{g['group']}` | {g['feature_count']} | "
            f"{fa['all_overs']['mae']:.2f} | {fb['all_overs']['mae']:.2f} | **{g['mean_all_overs_mae']:.2f}** | "
            f"{fa['over_15']['mae']:.2f} | {fb['over_15']['mae']:.2f} | **{g['mean_over_15_mae']:.2f}** |"
        )

    lines.extend([
        "",
        "## Chart",
        "",
        "- `results/eda/feature_group_comparison.png`",
    ])
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_feature_comparison(
    dev_csv: Path = DEFAULT_DEV_CSV,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
) -> dict:
    """Run Task 3.9 validation feature-group comparison and write reports + chart."""
    if not dev_csv.is_file():
        raise FileNotFoundError(f"Development dataset not found: {dev_csv}")
    df = pd.read_csv(dev_csv)
    report = compare_feature_groups(df)

    output_dir.mkdir(parents=True, exist_ok=True)
    _plot_comparison(report, output_dir / "feature_group_comparison.png")
    (output_dir / "feature_group_comparison.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    _write_markdown_report(report, output_dir / "feature_group_comparison.md")
    return report


def main() -> int:
    report = run_feature_comparison()
    print(f"Best all-overs group: {report['best_all_overs_group']}")
    print(f"Best over-15 group:   {report['best_over_15_group']}")
    for g in report["groups"]:
        print(
            f"  {g['group']:32s} ({g['feature_count']:2d} feats): "
            f"All MAE={g['mean_all_overs_mae']:.2f} | Over 15 MAE={g['mean_over_15_mae']:.2f}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
