"""Chronological validation, staged feature ablation, and hyperparameter tuning (Tasks 4.4-4.8).

Strictly uses development data (2023-2025) and the two chronological validation
folds (2023 -> 2024 and 2023-2024 -> 2025). Never reads test_2026.csv.

Run from repository root:
    python -m src.models.train_and_tune
"""

from __future__ import annotations

import itertools
import json
import sys
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import sklearn
import xgboost as xgb
from sklearn.base import BaseEstimator, RegressorMixin
from sklearn.feature_selection import VarianceThreshold
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.neighbors import KNeighborsRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from src.features.feature_builder import FEATURE_COLUMNS
from src.models.metrics import evaluate_predictions
from src.models.splits import build_validation_splits

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DEV_CSV = ROOT_DIR / "data" / "processed" / "development.csv"
DEFAULT_RESULTS_DIR = ROOT_DIR / "results" / "models"

RANDOM_SEED = 42
ALLOWED_DEV_SEASONS = {"2023", "2024", "2025"}
HIGHLIGHT_OVERS = (6, 10, 15, 19)
PARSIMONY_TOLERANCE_MAE = 0.10

MATCH_STATE_FEATURES: tuple[str, ...] = (
    "overs_completed",
    "current_score",
    "wickets_lost",
    "wickets_in_hand",
    "balls_left",
    "current_run_rate",
    "run_rate_projection",
)

BATTER_FEATURES: tuple[str, ...] = tuple(
    col
    for col in FEATURE_COLUMNS
    if col
    in {
        "runs_a",
        "balls_a",
        "live_sr_a",
        "runs_b",
        "balls_b",
        "live_sr_b",
        "pair_runs",
        "pair_balls",
        "pair_settled_count",
    }
    or col.startswith(("batter_a_", "batter_b_", "pair_mean_"))
)

PARTNERSHIP_AND_TEAM_FEATURES: tuple[str, ...] = (
    "partnership_sr",
    "partnership_avg_contrib",
    "partnership_sample_balls",
    "partnership_has_sufficient",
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
)

INTERACTION_FEATURES: tuple[str, ...] = tuple(
    col for col in FEATURE_COLUMNS if col.startswith("inter_")
)

CURATED_DOMAIN_FEATURES: tuple[str, ...] = MATCH_STATE_FEATURES + (
    "pair_balls",
    "pair_runs",
    "team_rem_runs_avg",
    "team_rem_wickets_avg",
    "venue_cond_rem_runs",
    "inter_depth_x_wickets_rem",
    "inter_crr_x_hist_accel",
)

FEATURE_STAGES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("stage_1_match_state", MATCH_STATE_FEATURES),
    ("stage_2_curated_domain", CURATED_DOMAIN_FEATURES),
    ("stage_3_plus_batters_and_settled", MATCH_STATE_FEATURES + BATTER_FEATURES),
    (
        "stage_4_plus_partnership_team_opp",
        MATCH_STATE_FEATURES + BATTER_FEATURES + PARTNERSHIP_AND_TEAM_FEATURES,
    ),
    (
        "stage_5_plus_enhanced_venue",
        MATCH_STATE_FEATURES + BATTER_FEATURES + PARTNERSHIP_AND_TEAM_FEATURES + VENUE_FEATURES,
    ),
    (
        "stage_6_plus_interactions",
        MATCH_STATE_FEATURES
        + BATTER_FEATURES
        + PARTNERSHIP_AND_TEAM_FEATURES
        + VENUE_FEATURES
        + INTERACTION_FEATURES,
    ),
)

DEFAULT_PARAM_GRIDS: dict[str, list[dict[str, Any]]] = {
    "linear_regression": [{}],
    "knn": [
        {"n_neighbors": k, "weights": w}
        for k, w in itertools.product((5, 11, 21, 35, 51), ("uniform", "distance"))
    ],
    "random_forest": [
        {"n_estimators": 200, "max_depth": d, "min_samples_leaf": leaf}
        for d, leaf in itertools.product((6, 10, 14), (3, 8, 15))
    ],
    "xgboost": [
        {"n_estimators": n, "max_depth": d, "learning_rate": lr, "subsample": 0.9, "colsample_bytree": 0.9}
        for d, lr, n in itertools.product((3, 4, 6), (0.03, 0.06, 0.10), (100, 200, 350))
    ]
    + [
        {
            "architecture": "hybrid_ridge_xgb",
            "ridge_alpha": alpha,
            "n_estimators": n,
            "max_depth": d,
            "learning_rate": lr,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "min_child_weight": 15,
            "reg_lambda": 10.0,
        }
        for alpha, d, lr, n in (
            (20.0, 3, 0.03, 150),
            (20.0, 3, 0.05, 100),
            (50.0, 3, 0.03, 150),
            (50.0, 3, 0.05, 100),
            (20.0, 2, 0.05, 150),
            (50.0, 2, 0.05, 150),
            (100.0, 3, 0.03, 150),
            (100.0, 3, 0.05, 100),
        )
    ],
}


def load_development_data(csv_path: Path = DEFAULT_DEV_CSV) -> pd.DataFrame:
    """Load development.csv and verify that held-out 2026 rows are absent."""
    if not csv_path.is_file():
        raise FileNotFoundError(f"Development dataset not found: {csv_path}")
    df = pd.read_csv(csv_path)
    if df.empty:
        raise ValueError("Development dataset is empty")
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons or not seasons.issubset(ALLOWED_DEV_SEASONS):
        raise ValueError(f"Invalid seasons in development dataset: {sorted(seasons)}")
    return df


class HybridRidgeXGBRegressor(BaseEstimator, RegressorMixin):
    """Smooth Ridge baseline on remaining run-rate paired with an XGBoost residual booster."""

    def __init__(
        self,
        *,
        ridge_alpha: float = 20.0,
        n_estimators: int = 150,
        max_depth: int = 3,
        learning_rate: float = 0.03,
        subsample: float = 0.8,
        colsample_bytree: float = 0.8,
        min_child_weight: int = 15,
        reg_lambda: float = 10.0,
        balls_left_idx: int = 4,
        random_seed: int = RANDOM_SEED,
    ) -> None:
        self.ridge_alpha = ridge_alpha
        self.n_estimators = n_estimators
        self.max_depth = max_depth
        self.learning_rate = learning_rate
        self.subsample = subsample
        self.colsample_bytree = colsample_bytree
        self.min_child_weight = min_child_weight
        self.reg_lambda = reg_lambda
        self.balls_left_idx = balls_left_idx
        self.random_seed = random_seed

    def fit(self, X: Any, y: Any) -> HybridRidgeXGBRegressor:
        """Fit linear remaining-run-rate Ridge baseline, then boost residuals with XGBoost."""
        x_arr = np.asarray(X, dtype=float)
        y_arr = np.asarray(y, dtype=float)
        ov_rem = np.maximum(x_arr[:, self.balls_left_idx] / 6.0, 1.0 / 6.0)

        self.linear_pipeline_ = Pipeline([
            ("scaler", StandardScaler()),
            ("ridge", Ridge(alpha=self.ridge_alpha)),
        ])
        self.linear_pipeline_.fit(x_arr, y_arr / ov_rem)
        base_pred = np.maximum(0.0, self.linear_pipeline_.predict(x_arr) * ov_rem)

        self.xgb_model_ = xgb.XGBRegressor(
            random_state=self.random_seed,
            n_jobs=-1,
            objective="reg:squarederror",
            n_estimators=self.n_estimators,
            max_depth=self.max_depth,
            learning_rate=self.learning_rate,
            subsample=self.subsample,
            colsample_bytree=self.colsample_bytree,
            min_child_weight=self.min_child_weight,
            reg_lambda=self.reg_lambda,
        )
        self.xgb_model_.fit(x_arr, y_arr - base_pred)
        return self

    def predict(self, X: Any) -> np.ndarray:
        """Predict clamped remaining runs from Ridge linear projection plus XGBoost residual."""
        x_arr = np.asarray(X, dtype=float)
        ov_rem = np.maximum(x_arr[:, self.balls_left_idx] / 6.0, 1.0 / 6.0)
        base_pred = np.maximum(0.0, self.linear_pipeline_.predict(x_arr) * ov_rem)
        return np.maximum(0.0, base_pred + self.xgb_model_.predict(x_arr))


def build_estimator_pipeline(
    model_family: str,
    params: dict[str, Any],
    random_seed: int = RANDOM_SEED,
) -> Pipeline:
    """Construct an sklearn Pipeline fitting imputation, selection, and scaling per fold."""
    common_steps: list[tuple[str, Any]] = [
        ("imputer", SimpleImputer(strategy="median")),
        ("selector", VarianceThreshold(threshold=0.0)),
    ]
    if model_family == "linear_regression":
        return Pipeline([
            *common_steps,
            ("scaler", StandardScaler()),
            ("model", LinearRegression()),
        ])
    if model_family == "knn":
        return Pipeline([
            *common_steps,
            ("scaler", StandardScaler()),
            ("model", KNeighborsRegressor(**params)),
        ])
    if model_family == "random_forest":
        return Pipeline([
            *common_steps,
            ("model", RandomForestRegressor(random_state=random_seed, n_jobs=-1, **params)),
        ])
    if model_family == "xgboost":
        if params.get("architecture") == "hybrid_ridge_xgb":
            xgb_params = {k: v for k, v in params.items() if k != "architecture"}
            return Pipeline([
                ("imputer", SimpleImputer(strategy="median")),
                ("model", HybridRidgeXGBRegressor(random_seed=random_seed, **xgb_params)),
            ])
        return Pipeline([
            *common_steps,
            (
                "model",
                xgb.XGBRegressor(
                    random_state=random_seed,
                    n_jobs=-1,
                    objective="reg:squarederror",
                    **params,
                ),
            ),
        ])
    raise ValueError(f"Unknown model family: {model_family}")


def compute_forecast_metrics(
    eval_df: pd.DataFrame,
    pred_remaining: np.ndarray,
) -> dict[str, Any]:
    """Compute clamped remaining-run & final-score metrics plus MAE by over."""
    clamped_rem = np.maximum(0.0, np.asarray(pred_remaining, dtype=float))
    current_score = eval_df["current_score"].astype(float).to_numpy()
    y_rem = eval_df["remaining_runs"].astype(float).to_numpy()
    y_total = current_score + y_rem
    pred_total = current_score + clamped_rem

    rem_metrics = evaluate_predictions(y_rem.tolist(), clamped_rem.tolist())
    total_metrics = evaluate_predictions(y_total.tolist(), pred_total.tolist())

    overs = eval_df["overs_completed"].astype(int).to_numpy()
    mae_by_over: dict[str, float] = {}
    for ov in sorted(np.unique(overs)):
        mask = overs == ov
        ov_err = np.abs(y_total[mask] - pred_total[mask])
        mae_by_over[str(int(ov))] = round(float(np.mean(ov_err)), 4)

    return {
        "row_count": int(len(eval_df)),
        "match_count": int(eval_df["match_id"].nunique()),
        "mae": round(float(total_metrics["mae"]), 4),
        "rmse": round(float(total_metrics["rmse"]), 4),
        "r2_remaining_runs": round(float(rem_metrics["r2"]), 4),
        "r2_final_score": round(float(total_metrics["r2"]), 4),
        "mae_by_over": mae_by_over,
        "highlight_overs_mae": {
            str(ov): mae_by_over.get(str(ov))
            for ov in HIGHLIGHT_OVERS
            if str(ov) in mae_by_over
        },
    }


def _evaluate_run_rate_baseline(folds: tuple[Any, Any]) -> dict[str, Any]:
    fold_results: dict[str, Any] = {}
    for fold in folds:
        eval_df = pd.DataFrame(list(fold.eval_rows))
        proj = eval_df["run_rate_projection"].astype(float).to_numpy()
        curr = eval_df["current_score"].astype(float).to_numpy()
        fold_results[fold.name] = compute_forecast_metrics(eval_df, np.maximum(0.0, proj - curr))

    return _aggregate_fold_entry("run_rate_baseline", "none", {}, (), fold_results)


def _aggregate_fold_entry(
    model_family: str,
    stage_name: str,
    params: dict[str, Any],
    features: tuple[str, ...],
    fold_results: dict[str, Any],
) -> dict[str, Any]:
    fold_names = tuple(fold_results.keys())
    mean_mae = float(np.mean([fold_results[f]["mae"] for f in fold_names]))
    mean_rmse = float(np.mean([fold_results[f]["rmse"] for f in fold_names]))
    mean_r2_rem = float(np.mean([fold_results[f]["r2_remaining_runs"] for f in fold_names]))
    mean_r2_tot = float(np.mean([fold_results[f]["r2_final_score"] for f in fold_names]))

    all_over_keys = sorted(
        {k for f in fold_names for k in fold_results[f]["mae_by_over"]},
        key=int,
    )
    mean_mae_by_over = {
        ov: round(
            float(
                np.mean([
                    fold_results[f]["mae_by_over"][ov]
                    for f in fold_names
                    if ov in fold_results[f]["mae_by_over"]
                ])
            ),
            4,
        )
        for ov in all_over_keys
    }

    return {
        "model_family": model_family,
        "stage_name": stage_name,
        "feature_count": len(features),
        "features": list(features),
        "params": params,
        "mean_val_mae": round(mean_mae, 4),
        "mean_val_rmse": round(mean_rmse, 4),
        "mean_val_r2_remaining_runs": round(mean_r2_rem, 4),
        "mean_val_r2_final_score": round(mean_r2_tot, 4),
        "mean_mae_by_over": mean_mae_by_over,
        "highlight_overs_mae": {
            str(ov): mean_mae_by_over.get(str(ov))
            for ov in HIGHLIGHT_OVERS
            if str(ov) in mean_mae_by_over
        },
        "folds": fold_results,
    }


def run_validation_study(
    df: pd.DataFrame,
    *,
    param_grids: dict[str, list[dict[str, Any]]] | None = None,
    feature_stages: tuple[tuple[str, tuple[str, ...]], ...] = FEATURE_STAGES,
    random_seed: int = RANDOM_SEED,
) -> dict[str, Any]:
    """Run staged feature ablation and hyperparameter tuning across both validation folds."""
    if df.empty:
        raise ValueError("Development dataset is empty")
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons or not seasons.issubset(ALLOWED_DEV_SEASONS):
        raise ValueError(f"Validation study must not include 2026 (got {sorted(seasons)})")

    grids = param_grids or DEFAULT_PARAM_GRIDS
    val_a, val_b = build_validation_splits(df.to_dict(orient="records"))
    folds = (val_a, val_b)

    fold_data: dict[str, tuple[pd.DataFrame, pd.DataFrame]] = {
        fold.name: (pd.DataFrame(list(fold.train_rows)), pd.DataFrame(list(fold.eval_rows)))
        for fold in folds
    }

    baseline_entry = _evaluate_run_rate_baseline(folds)
    all_trials: list[dict[str, Any]] = []
    best_by_family_stage: list[dict[str, Any]] = []

    for stage_name, stage_cols in feature_stages:
        col_list = list(stage_cols)
        for family in ("linear_regression", "knn", "random_forest", "xgboost"):
            stage_family_trials: list[dict[str, Any]] = []
            for params in grids[family]:
                fold_results: dict[str, Any] = {}
                for fold in folds:
                    train_df, eval_df = fold_data[fold.name]
                    x_train = train_df[col_list].astype(float).to_numpy()
                    y_train = train_df["remaining_runs"].astype(float).to_numpy()
                    x_eval = eval_df[col_list].astype(float).to_numpy()

                    pipe = build_estimator_pipeline(family, params, random_seed=random_seed)
                    pipe.fit(x_train, y_train)
                    preds = pipe.predict(x_eval)
                    fold_results[fold.name] = compute_forecast_metrics(eval_df, preds)

                trial = _aggregate_fold_entry(family, stage_name, params, stage_cols, fold_results)
                all_trials.append(trial)
                stage_family_trials.append(trial)

            best_sf = min(stage_family_trials, key=lambda t: t["mean_val_mae"])
            best_by_family_stage.append(best_sf)

    # Best overall per model family across all stages
    best_by_family: dict[str, dict[str, Any]] = {}
    for family in ("linear_regression", "knn", "random_forest", "xgboost"):
        family_best = min(
            (t for t in best_by_family_stage if t["model_family"] == family),
            key=lambda t: t["mean_val_mae"],
        )
        best_by_family[family] = family_best

    # Selection with parsimony preference when MAE is within PARSIMONY_TOLERANCE_MAE
    best_overall = min(best_by_family.values(), key=lambda t: t["mean_val_mae"])
    complexity_rank = {"linear_regression": 0, "knn": 1, "random_forest": 2, "xgboost": 3}
    close_candidates = [
        t
        for t in best_by_family_stage
        if t["mean_val_mae"] <= best_overall["mean_val_mae"] + PARSIMONY_TOLERANCE_MAE
    ]
    selected = min(
        close_candidates,
        key=lambda t: (
            complexity_rank[t["model_family"]],
            t["feature_count"],
            t["mean_val_mae"],
        ),
    )

    fold_metadata = {
        fold.name: {
            "train_seasons": list(fold.train_seasons),
            "eval_seasons": list(fold.eval_seasons),
            "train_rows": len(fold_data[fold.name][0]),
            "train_matches": int(fold_data[fold.name][0]["match_id"].nunique()),
            "eval_rows": len(fold_data[fold.name][1]),
            "eval_matches": int(fold_data[fold.name][1]["match_id"].nunique()),
        }
        for fold in folds
    }

    return {
        "random_seed": random_seed,
        "versions": {
            "python": sys.version.split()[0],
            "scikit_learn": sklearn.__version__,
            "xgboost": xgb.__version__,
            "pandas": pd.__version__,
            "numpy": np.__version__,
        },
        "validation_folds": fold_metadata,
        "param_grids": grids,
        "feature_stages": {name: list(cols) for name, cols in feature_stages},
        "baseline": baseline_entry,
        "best_by_family": best_by_family,
        "staged_best": best_by_family_stage,
        "total_trials": len(all_trials),
        "parsimony_tolerance_mae": PARSIMONY_TOLERANCE_MAE,
        "selected_pipeline": selected,
    }


def _plot_validation_comparison(summary: dict[str, Any], out_path: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(14, 5.5))
    fig.suptitle("Phase 4 Chronological Validation Summary (2024 & 2025 Folds)", fontsize=14, fontweight="bold")

    entries = [summary["baseline"]] + [
        summary["best_by_family"][f]
        for f in ("linear_regression", "knn", "random_forest", "xgboost")
    ]
    labels = [
        f"{e['model_family']}\n({e['feature_count']} feats)" if e["feature_count"] else "run_rate\nbaseline"
        for e in entries
    ]
    maes = [e["mean_val_mae"] for e in entries]
    colors = ["#7f7f7f", "#1f77b4", "#9467bd", "#2ca02c", "#d62728"]

    ax = axes[0]
    bars = ax.bar(labels, maes, color=colors, edgecolor="white")
    ax.set_ylabel("2-Fold Mean Validation MAE (Runs)")
    ax.set_title("Best Tuned Pipeline per Model Family")
    for bar, val in zip(bars, maes):
        ax.text(bar.get_x() + bar.get_width() / 2, val + 0.3, f"{val:.2f}", ha="center", va="bottom", fontsize=9)

    ax2 = axes[1]
    for e, color in zip(entries, colors):
        ov_dict = e["mean_mae_by_over"]
        overs = sorted(int(k) for k in ov_dict)
        vals = [ov_dict[str(o)] for o in overs]
        ax2.plot(overs, vals, marker="o", linewidth=1.8, markersize=4, label=e["model_family"], color=color)

    ax2.set_title("Mean Validation MAE by Completed Over (1–19)")
    ax2.set_xlabel("Overs Completed")
    ax2.set_ylabel("MAE (Runs)")
    ax2.set_xticks(range(1, 20, 2))
    ax2.grid(alpha=0.25)
    ax2.legend(fontsize=8)

    plt.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def _write_validation_markdown(summary: dict[str, Any], out_path: Path) -> None:
    sel = summary["selected_pipeline"]
    folds = summary["validation_folds"]
    lines = [
        "# CricForecast Phase 4 Validation & Model Selection Report (Tasks 4.4–4.8)",
        "",
        "Evaluated strictly on chronological development folds (`2023 -> 2024` and `2023–2024 -> 2025`).",
        "Held-out `2026` data remained sealed throughout all tuning and selection.",
        "",
        f"- **Random seed:** `{summary['random_seed']}`",
        f"- **Versions:** `scikit-learn=={summary['versions']['scikit_learn']}`, `xgboost=={summary['versions']['xgboost']}`",
        f"- **Total grid trials evaluated:** `{summary['total_trials']}`",
        "",
        "## Validation Fold Sizes",
        "",
        "| Fold | Train Seasons | Eval Season | Train Matches / Rows | Eval Matches / Rows |",
        "|---|---|---|---:|---:|",
    ]
    for fname, meta in folds.items():
        lines.append(
            f"| `{fname}` | {', '.join(meta['train_seasons'])} | {', '.join(meta['eval_seasons'])} | "
            f"{meta['train_matches']} / {meta['train_rows']:,} | {meta['eval_matches']} / {meta['eval_rows']:,} |"
        )

    lines.extend([
        "",
        "## Best Model per Family (2-Fold Mean)",
        "",
        "| Model Family | Stage | Feats | Mean MAE | Mean RMSE | Mean R² (Rem) | Mean R² (Total) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ])
    entries = [summary["baseline"]] + [
        summary["best_by_family"][f]
        for f in ("linear_regression", "knn", "random_forest", "xgboost")
    ]
    for e in entries:
        ho = e["highlight_overs_mae"]
        lines.append(
            f"| `{e['model_family']}` | `{e['stage_name']}` | {e['feature_count']} | "
            f"**{e['mean_val_mae']:.2f}** | {e['mean_val_rmse']:.2f} | "
            f"{e['mean_val_r2_remaining_runs']:.3f} | {e['mean_val_r2_final_score']:.3f} | "
            f"{ho.get('6', 0.0):.2f} | {ho.get('10', 0.0):.2f} | {ho.get('15', 0.0):.2f} | {ho.get('19', 0.0):.2f} |"
        )

    lines.extend([
        "",
        "## Staged Feature Ablation Summary (Best Tuned MAE per Stage & Family)",
        "",
        "| Stage | Feats | Linear | KNN | Random Forest | XGBoost |",
        "|---|---:|---:|---:|---:|---:|",
    ])
    for stage_name, stage_cols in FEATURE_STAGES:
        by_fam = {
            e["model_family"]: e["mean_val_mae"]
            for e in summary["staged_best"]
            if e["stage_name"] == stage_name
        }
        lines.append(
            f"| `{stage_name}` | {len(stage_cols)} | "
            f"{by_fam['linear_regression']:.2f} | {by_fam['knn']:.2f} | "
            f"{by_fam['random_forest']:.2f} | {by_fam['xgboost']:.2f} |"
        )

    lines.extend([
        "",
        "## Selected Pipeline (Frozen Prior to 2026 Testing)",
        "",
        f"- **Model family:** `{sel['model_family']}`",
        f"- **Feature stage:** `{sel['stage_name']}` (`{sel['feature_count']}` features)",
        f"- **Hyperparameters:** `{json.dumps(sel['params'])}`",
        f"- **2-Fold Mean MAE:** `{sel['mean_val_mae']:.2f}` runs (`RMSE={sel['mean_val_rmse']:.2f}`, `R²_rem={sel['mean_val_r2_remaining_runs']:.3f}`, `R²_total={sel['mean_val_r2_final_score']:.3f}`)",
        "",
        "## Chart",
        "",
        "- `results/models/validation_comparison.png`",
    ])
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_and_save_validation_study(
    dev_csv: Path = DEFAULT_DEV_CSV,
    results_dir: Path = DEFAULT_RESULTS_DIR,
    *,
    param_grids: dict[str, list[dict[str, Any]]] | None = None,
) -> dict[str, Any]:
    """Execute Tasks 4.4-4.8 validation study and save JSON, Markdown, and chart."""
    df = load_development_data(dev_csv)
    summary = run_validation_study(df, param_grids=param_grids)

    results_dir.mkdir(parents=True, exist_ok=True)
    (results_dir / "validation_summary.json").write_text(
        json.dumps(summary, indent=2) + "\n", encoding="utf-8"
    )
    _write_validation_markdown(summary, results_dir / "validation_report.md")
    _plot_validation_comparison(summary, results_dir / "validation_comparison.png")
    return summary


def main() -> int:
    summary = run_and_save_validation_study()
    sel = summary["selected_pipeline"]
    print(f"Completed {summary['total_trials']} validation trials (seed={summary['random_seed']}).")
    print(
        f"Baseline Mean MAE: {summary['baseline']['mean_val_mae']:.2f} | "
        f"Selected: {sel['model_family']} ({sel['stage_name']}, {sel['feature_count']} feats) -> "
        f"Mean MAE={sel['mean_val_mae']:.2f}, RMSE={sel['mean_val_rmse']:.2f}, "
        f"R2(rem)={sel['mean_val_r2_remaining_runs']:.3f}"
    )
    for fam in ("linear_regression", "knn", "random_forest", "xgboost"):
        e = summary["best_by_family"][fam]
        print(
            f"  {fam:18s}: stage={e['stage_name']} MAE={e['mean_val_mae']:.2f} "
            f"RMSE={e['mean_val_rmse']:.2f} params={e['params']}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
