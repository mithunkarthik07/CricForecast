"""Locked 2026 evaluation and 2023-2026 production model packaging (Tasks 4.9-4.11).

Run from repository root after Tasks 4.4-4.8 (`results/models/validation_summary.json`):
    python -m src.models.evaluate_and_package
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import sklearn
import xgboost as xgb

from src.features.historical_store import HistoricalStore
from src.models.train_and_tune import (
    RANDOM_SEED,
    build_estimator_pipeline,
    compute_forecast_metrics,
)

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_PROCESSED_DIR = ROOT_DIR / "data" / "processed"
DEFAULT_DEV_CSV = DEFAULT_PROCESSED_DIR / "development.csv"
DEFAULT_TEST_CSV = DEFAULT_PROCESSED_DIR / "test_2026.csv"
DEFAULT_FULL_CSV = DEFAULT_PROCESSED_DIR / "model_dataset.csv"
DEFAULT_DELIVERIES_CSV = DEFAULT_PROCESSED_DIR / "all_deliveries.csv"
DEFAULT_RESULTS_DIR = ROOT_DIR / "results" / "models"
DEFAULT_MODELS_DIR = ROOT_DIR / "models"
DEFAULT_VALIDATION_SUMMARY = DEFAULT_RESULTS_DIR / "validation_summary.json"

MODEL_VERSION = "cricforecast-xgb-v1.1.0"


def load_frozen_selection(validation_summary_path: Path = DEFAULT_VALIDATION_SUMMARY) -> dict[str, Any]:
    """Load the frozen model family, stage, feature list, and hyperparameters."""
    if not validation_summary_path.is_file():
        raise FileNotFoundError(
            f"Validation summary not found: {validation_summary_path}. Run train_and_tune first."
        )
    summary = json.loads(validation_summary_path.read_text(encoding="utf-8"))
    selected = summary["selected_pipeline"]
    return {
        "model_family": str(selected["model_family"]),
        "stage_name": str(selected["stage_name"]),
        "features": list(selected["features"]),
        "params": dict(selected["params"]),
        "random_seed": int(summary.get("random_seed", RANDOM_SEED)),
        "validation_mean_mae": float(selected["mean_val_mae"]),
    }


def evaluate_locked_model_on_2026(
    dev_df: pd.DataFrame,
    test_df: pd.DataFrame,
    frozen_config: dict[str, Any],
) -> tuple[Any, dict[str, Any], pd.DataFrame]:
    """Fit on 2023-2025 development data only and evaluate once on 2026."""
    dev_seasons = {str(s).strip() for s in dev_df["season"].unique()}
    test_seasons = {str(s).strip() for s in test_df["season"].unique()}
    if "2026" in dev_seasons:
        raise ValueError("Development data must not contain 2026 before locked evaluation")
    if test_seasons != {"2026"}:
        raise ValueError(f"Expected test data to contain only 2026, got {sorted(test_seasons)}")

    dev_ids = set(dev_df["match_id"].astype(str))
    test_ids = set(test_df["match_id"].astype(str))
    if dev_ids & test_ids:
        raise ValueError("Overlapping match_ids between development and 2026 test set")

    features = frozen_config["features"]
    x_train = dev_df[features].astype(float).to_numpy()
    y_train = dev_df["remaining_runs"].astype(float).to_numpy()

    locked_pipeline = build_estimator_pipeline(
        frozen_config["model_family"],
        frozen_config["params"],
        random_seed=frozen_config["random_seed"],
    )
    locked_pipeline.fit(x_train, y_train)

    x_test = test_df[features].astype(float).to_numpy()
    raw_pred_rem = locked_pipeline.predict(x_test)
    pred_rem = np.maximum(0.0, raw_pred_rem)
    current_score = test_df["current_score"].astype(float).to_numpy()
    actual_rem = test_df["remaining_runs"].astype(float).to_numpy()
    actual_total = current_score + actual_rem
    pred_total = current_score + pred_rem

    rr_proj = test_df["run_rate_projection"].astype(float).to_numpy()
    rr_pred_rem = np.maximum(0.0, rr_proj - current_score)

    ml_metrics = compute_forecast_metrics(test_df, pred_rem)
    baseline_metrics = compute_forecast_metrics(test_df, rr_pred_rem)

    abs_err_ml = np.abs(actual_total - pred_total)
    abs_err_base = np.abs(actual_total - (current_score + rr_pred_rem))
    signed_err_ml = pred_total - actual_total

    predictions_df = pd.DataFrame({
        "match_id": test_df["match_id"].astype(str),
        "match_date": test_df["match_date"].astype(str),
        "season": test_df["season"].astype(str),
        "batting_team": test_df["batting_team"].astype(str),
        "bowling_team": test_df["bowling_team"].astype(str),
        "venue": test_df["venue"].astype(str),
        "overs_completed": test_df["overs_completed"].astype(int),
        "current_score": current_score.astype(int),
        "wickets_lost": test_df["wickets_lost"].astype(int),
        "actual_remaining_runs": actual_rem.astype(int),
        "actual_final_score": actual_total.astype(int),
        "run_rate_projection": np.round(rr_proj, 2),
        "predicted_remaining_runs": np.round(pred_rem, 2),
        "predicted_final_score": np.round(pred_total, 2),
        "signed_error_ml": np.round(signed_err_ml, 2),
        "abs_error_ml": np.round(abs_err_ml, 2),
        "abs_error_baseline": np.round(abs_err_base, 2),
    })

    # Error breakdown by phase & worst misses
    overs = test_df["overs_completed"].astype(int).to_numpy()
    phase_breakdown = {}
    for label, lo, hi in (("powerplay_1_6", 1, 6), ("middle_7_15", 7, 15), ("death_16_19", 16, 19)):
        mask = (overs >= lo) & (overs <= hi)
        phase_breakdown[label] = {
            "rows": int(mask.sum()),
            "ml_mae": round(float(np.mean(abs_err_ml[mask])), 4),
            "baseline_mae": round(float(np.mean(abs_err_base[mask])), 4),
        }

    worst_misses = (
        predictions_df.sort_values("abs_error_ml", ascending=False)
        .head(5)
        .to_dict(orient="records")
    )

    report = {
        "evaluation_type": "held_out_2026_single_evaluation",
        "frozen_config": frozen_config,
        "train_dataset": {
            "seasons": sorted(dev_seasons),
            "matches": int(dev_df["match_id"].nunique()),
            "rows": int(len(dev_df)),
        },
        "test_dataset": {
            "seasons": sorted(test_seasons),
            "matches": int(test_df["match_id"].nunique()),
            "rows": int(len(test_df)),
        },
        "ml_model": ml_metrics,
        "run_rate_baseline": baseline_metrics,
        "mae_improvement_vs_baseline": round(
            float(baseline_metrics["mae"] - ml_metrics["mae"]), 4
        ),
        "error_distribution": {
            "mean_bias_runs": round(float(np.mean(signed_err_ml)), 4),
            "median_abs_error": round(float(np.median(abs_err_ml)), 4),
            "p75_abs_error": round(float(np.percentile(abs_err_ml, 75)), 4),
            "p90_abs_error": round(float(np.percentile(abs_err_ml, 90)), 4),
            "within_10_runs_pct": round(float(100.0 * np.mean(abs_err_ml <= 10.0)), 2),
            "within_20_runs_pct": round(float(100.0 * np.mean(abs_err_ml <= 20.0)), 2),
        },
        "phase_breakdown": phase_breakdown,
        "worst_5_misses": worst_misses,
    }
    return locked_pipeline, report, predictions_df


def refit_and_package_production_model(
    full_df: pd.DataFrame,
    frozen_config: dict[str, Any],
    *,
    models_dir: Path = DEFAULT_MODELS_DIR,
    deliveries_csv: Path = DEFAULT_DELIVERIES_CSV,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Refit the identical selected pipeline on 2023-2026 and package with metadata."""
    seasons = sorted({str(s).strip() for s in full_df["season"].unique()})
    if seasons != ["2023", "2024", "2025", "2026"]:
        raise ValueError(f"Expected 2023-2026 seasons for production refit, got {seasons}")

    features = frozen_config["features"]
    x_full = full_df[features].astype(float).to_numpy()
    y_full = full_df["remaining_runs"].astype(float).to_numpy()

    prod_pipeline = build_estimator_pipeline(
        frozen_config["model_family"],
        frozen_config["params"],
        random_seed=frozen_config["random_seed"],
    )
    prod_pipeline.fit(x_full, y_full)

    cutoff_date = str(full_df["match_date"].astype(str).max())
    dependency_versions = {
        "python": sys.version.split()[0],
        "scikit_learn": sklearn.__version__,
        "xgboost": xgb.__version__,
        "joblib": joblib.__version__,
        "pandas": pd.__version__,
        "numpy": np.__version__,
    }

    manifest = {
        "model_version": MODEL_VERSION,
        "model_family": frozen_config["model_family"],
        "stage_name": frozen_config["stage_name"],
        "feature_order": features,
        "feature_count": len(features),
        "hyperparameters": frozen_config["params"],
        "random_seed": frozen_config["random_seed"],
        "preprocessing_steps": [step_name for step_name, _ in prod_pipeline.steps],
        "refit_seasons": seasons,
        "refit_matches": int(full_df["match_id"].nunique()),
        "refit_rows": int(len(full_df)),
        "cutoff_date": cutoff_date,
        "historical_lookup_sources": [
            "data/raw/ipl_json.zip",
            "data/processed/all_deliveries.csv",
        ],
        "dependency_versions": dependency_versions,
        "evaluation_note": (
            "Held-out 2026 test metrics belong strictly to the locked 2023-2025 model "
            "and must never be attributed to this 2023-2026 production refit."
        ),
    }

    bundle = {
        "pipeline": prod_pipeline,
        **manifest,
    }

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, models_dir / "production_model.joblib")

    if deliveries_csv.is_file():
        store = HistoricalStore.from_csv(deliveries_csv)
        joblib.dump(store, models_dir / "historical_store.joblib")
        manifest["historical_store_innings"] = len(store._innings)
        manifest["historical_store_batters"] = len(store._batter_records)

    return bundle, manifest


def _plot_test_2026(report: dict[str, Any], pred_df: pd.DataFrame, out_path: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(14, 5.5))
    fig.suptitle("Held-Out 2026 Test Set Evaluation (Locked 2023–2025 Model)", fontsize=14, fontweight="bold")

    ml_ov = report["ml_model"]["mae_by_over"]
    base_ov = report["run_rate_baseline"]["mae_by_over"]
    overs = sorted(int(k) for k in ml_ov)

    ax = axes[0]
    ax.plot(overs, [base_ov[str(o)] for o in overs], marker="s", linestyle="--", color="#7f7f7f", label="Run-Rate Baseline")
    ax.plot(overs, [ml_ov[str(o)] for o in overs], marker="o", linewidth=2.2, color="#d62728", label="Frozen XGBoost (Stage 1)")
    ax.set_title(f"MAE by Completed Over (ML={report['ml_model']['mae']:.2f} vs Base={report['run_rate_baseline']['mae']:.2f})")
    ax.set_xlabel("Overs Completed")
    ax.set_ylabel("MAE (Runs)")
    ax.set_xticks(range(1, 20, 2))
    ax.grid(alpha=0.25)
    ax.legend()

    ax2 = axes[1]
    actual = pred_df["actual_final_score"].to_numpy()
    predicted = pred_df["predicted_final_score"].to_numpy()
    o15 = pred_df["overs_completed"].to_numpy() == 15
    ax2.scatter(actual[~o15], predicted[~o15], alpha=0.28, s=18, color="#1f77b4", label="Other overs")
    ax2.scatter(actual[o15], predicted[o15], alpha=0.85, s=36, color="#ff7f0e", edgecolor="black", linewidth=0.5, label="Over 15")
    lo = min(float(actual.min()), float(predicted.min())) - 5
    hi = max(float(actual.max()), float(predicted.max())) + 5
    ax2.plot([lo, hi], [lo, hi], "k--", linewidth=1.2, label="Perfect forecast")
    ax2.set_title("Predicted vs. Actual First-Innings Total (2026)")
    ax2.set_xlabel("Actual Final Score")
    ax2.set_ylabel("Predicted Final Score")
    ax2.legend()

    plt.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def _write_test_2026_markdown(report: dict[str, Any], out_path: Path) -> None:
    ml = report["ml_model"]
    base = report["run_rate_baseline"]
    ed = report["error_distribution"]
    cfg = report["frozen_config"]

    lines = [
        "# CricForecast Held-Out 2026 Evaluation Report (Tasks 4.9–4.10)",
        "",
        "Single held-out evaluation of the locked `2023–2025` pipeline on `test_2026.csv`.",
        "Hyperparameters and selected features were frozen before touching 2026.",
        "",
        f"- **Locked pipeline:** `{cfg['model_family']}` (`{cfg['stage_name']}`, `{len(cfg['features'])}` features, seed `{cfg['random_seed']}`)",
        f"- **Train (`2023–2025`):** `{report['train_dataset']['matches']}` matches / `{report['train_dataset']['rows']:,}` rows",
        f"- **Test (`2026`):** `{report['test_dataset']['matches']}` matches / `{report['test_dataset']['rows']:,}` rows",
        "",
        "## Overall Test Comparison",
        "",
        "| Model | MAE (Runs) | RMSE (Runs) | R² (Remaining) | R² (Final Score) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
        (
            f"| `run_rate_baseline` | {base['mae']:.2f} | {base['rmse']:.2f} | "
            f"{base['r2_remaining_runs']:.3f} | {base['r2_final_score']:.3f} | "
            f"{base['highlight_overs_mae']['6']:.2f} | {base['highlight_overs_mae']['10']:.2f} | "
            f"{base['highlight_overs_mae']['15']:.2f} | {base['highlight_overs_mae']['19']:.2f} |"
        ),
        (
            f"| **`xgboost` (locked 2023–2025)** | **{ml['mae']:.2f}** | **{ml['rmse']:.2f}** | "
            f"{ml['r2_remaining_runs']:.3f} | {ml['r2_final_score']:.3f} | "
            f"{ml['highlight_overs_mae']['6']:.2f} | {ml['highlight_overs_mae']['10']:.2f} | "
            f"{ml['highlight_overs_mae']['15']:.2f} | {ml['highlight_overs_mae']['19']:.2f} |"
        ),
        "",
        f"- **Overall MAE improvement vs. run-rate baseline:** `{report['mae_improvement_vs_baseline']:+.2f}` runs",
        f"- **Mean bias (pred − actual):** `{ed['mean_bias_runs']:+.2f}` runs",
        f"- **Median |error|:** `{ed['median_abs_error']:.2f}` runs (`p90={ed['p90_abs_error']:.2f}`)",
        f"- **Within 10 runs:** `{ed['within_10_runs_pct']:.1f}%` | **Within 20 runs:** `{ed['within_20_runs_pct']:.1f}%`",
        "",
        "## Error Breakdown by Phase",
        "",
        "| Phase | Rows | Locked ML MAE | Baseline MAE |",
        "|---|---:|---:|---:|",
    ]
    for phase, stats in report["phase_breakdown"].items():
        lines.append(
            f"| `{phase}` | {stats['rows']:,} | {stats['ml_mae']:.2f} | {stats['baseline_mae']:.2f} |"
        )

    lines.extend([
        "",
        "## Chart & Predictions",
        "",
        "- `results/models/test_2026_evaluation.png`",
        "- `results/models/test_2026_predictions.csv`",
        "- `results/models/production_manifest.json` *(2023–2026 refit for deployment; held-out scores above belong strictly to the locked 2023–2025 model)*",
    ])
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_evaluate_and_package(
    *,
    dev_csv: Path = DEFAULT_DEV_CSV,
    test_csv: Path = DEFAULT_TEST_CSV,
    full_csv: Path = DEFAULT_FULL_CSV,
    deliveries_csv: Path = DEFAULT_DELIVERIES_CSV,
    validation_summary_path: Path = DEFAULT_VALIDATION_SUMMARY,
    results_dir: Path = DEFAULT_RESULTS_DIR,
    models_dir: Path = DEFAULT_MODELS_DIR,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Run Tasks 4.9-4.11: evaluate locked 2023-2025 model on 2026 and refit 2023-2026."""
    frozen_config = load_frozen_selection(validation_summary_path)
    dev_df = pd.read_csv(dev_csv)
    test_df = pd.read_csv(test_csv)
    full_df = pd.read_csv(full_csv)

    locked_pipeline, report, pred_df = evaluate_locked_model_on_2026(dev_df, test_df, frozen_config)

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {"pipeline": locked_pipeline, "frozen_config": frozen_config},
        models_dir / "locked_2023_2025_model.joblib",
    )

    results_dir.mkdir(parents=True, exist_ok=True)
    pred_df.to_csv(results_dir / "test_2026_predictions.csv", index=False)
    (results_dir / "test_2026_report.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    _write_test_2026_markdown(report, results_dir / "test_2026_report.md")
    _plot_test_2026(report, pred_df, results_dir / "test_2026_evaluation.png")

    _, manifest = refit_and_package_production_model(
        full_df,
        frozen_config,
        models_dir=models_dir,
        deliveries_csv=deliveries_csv,
    )
    (results_dir / "production_manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )
    return report, manifest


def main() -> int:
    report, manifest = run_evaluate_and_package()
    ml = report["ml_model"]
    base = report["run_rate_baseline"]
    print(
        f"2026 Held-Out Test ({report['test_dataset']['matches']} matches, {report['test_dataset']['rows']} rows): "
        f"ML MAE={ml['mae']:.2f} vs Baseline MAE={base['mae']:.2f} "
        f"(improvement {report['mae_improvement_vs_baseline']:+.2f})"
    )
    print(
        f"  RMSE={ml['rmse']:.2f} | R2(rem)={ml['r2_remaining_runs']:.3f} | "
        f"R2(total)={ml['r2_final_score']:.3f} | Highlight overs MAE={ml['highlight_overs_mae']}"
    )
    print(
        f"Packaged production refit: {manifest['model_version']} "
        f"({manifest['refit_matches']} matches, {manifest['refit_rows']} rows, cutoff={manifest['cutoff_date']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
