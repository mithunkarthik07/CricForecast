"""Exploratory feature distributions and correlations on development data (Task 3.7).

Run from repository root:
    python -m src.analysis.eda_plots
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

from src.features.feature_builder import FEATURE_COLUMNS

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DEV_CSV = ROOT_DIR / "data" / "processed" / "development.csv"
DEFAULT_OUTPUT_DIR = ROOT_DIR / "results" / "eda"
ALLOWED_DEV_SEASONS = {"2023", "2024", "2025"}

KEY_HEATMAP_FEATURES: tuple[str, ...] = (
    "overs_completed",
    "current_score",
    "wickets_lost",
    "current_run_rate",
    "last_5_runs",
    "pair_runs",
    "pair_mean_prior_sr",
    "pair_mean_form10_sr",
    "team_rem_runs_avg",
    "opp_rem_runs_conceded_avg",
    "opp_rem_economy",
    "venue_first_innings_avg",
    "venue_rem_runs_avg",
    "remaining_runs",
)


def load_development_dataframe(csv_path: Path = DEFAULT_DEV_CSV) -> pd.DataFrame:
    """Load development.csv and verify that held-out 2026 rows are absent."""
    if not csv_path.is_file():
        raise FileNotFoundError(f"Development dataset not found: {csv_path}")
    df = pd.read_csv(csv_path)
    if df.empty:
        raise ValueError("Development dataset is empty")
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons or not seasons.issubset(ALLOWED_DEV_SEASONS):
        raise ValueError(f"Unexpected seasons in development dataset: {sorted(seasons)}")
    return df


def compute_eda_summary(df: pd.DataFrame) -> dict:
    """Compute distribution stats and Pearson correlations with remaining_runs."""
    seasons = {str(s).strip() for s in df["season"].unique()}
    if "2026" in seasons:
        raise ValueError("Held-out season 2026 must not be included in EDA")

    feature_cols = [c for c in FEATURE_COLUMNS if c in df.columns]
    target = df["remaining_runs"].astype(float)

    summary_cols = (
        "remaining_runs",
        "overs_completed",
        "current_score",
        "wickets_lost",
        "current_run_rate",
        "last_5_runs",
        "pair_runs",
        "team_rem_runs_avg",
        "opp_rem_runs_conceded_avg",
        "venue_rem_runs_avg",
    )
    distributions: dict[str, dict[str, float]] = {}
    for col in summary_cols:
        if col not in df.columns:
            continue
        series = df[col].astype(float)
        distributions[col] = {
            "mean": round(float(series.mean()), 4),
            "std": round(float(series.std(ddof=1)) if len(series) > 1 else 0.0, 4),
            "min": round(float(series.min()), 4),
            "p25": round(float(series.quantile(0.25)), 4),
            "median": round(float(series.median()), 4),
            "p75": round(float(series.quantile(0.75)), 4),
            "max": round(float(series.max()), 4),
        }

    corr_all: dict[str, float] = {}
    over15_df = df[df["overs_completed"].astype(int) == 15]
    corr_over15: dict[str, float] = {}

    for col in feature_cols:
        series = df[col].astype(float)
        if series.nunique(dropna=True) > 1 and target.nunique(dropna=True) > 1:
            corr_all[col] = round(float(series.corr(target)), 4)
        else:
            corr_all[col] = 0.0

        if len(over15_df) > 1:
            s15 = over15_df[col].astype(float)
            t15 = over15_df["remaining_runs"].astype(float)
            if s15.nunique(dropna=True) > 1 and t15.nunique(dropna=True) > 1:
                corr_over15[col] = round(float(s15.corr(t15)), 4)
            else:
                corr_over15[col] = 0.0

    sorted_corr = sorted(corr_all.items(), key=lambda kv: abs(kv[1]), reverse=True)
    sorted_corr_15 = sorted(corr_over15.items(), key=lambda kv: abs(kv[1]), reverse=True)

    return {
        "row_count": int(len(df)),
        "match_count": int(df["match_id"].nunique()) if "match_id" in df.columns else 0,
        "seasons": {str(k): int(v) for k, v in sorted(df["season"].astype(str).value_counts().items())},
        "distributions": distributions,
        "correlations_all_overs": dict(sorted_corr),
        "correlations_over_15": dict(sorted_corr_15),
    }


def _plot_distributions(df: pd.DataFrame, out_path: Path) -> None:
    fig, axes = plt.subplots(2, 2, figsize=(12, 9))
    fig.suptitle("CricForecast Development Data Distributions (2023–2025)", fontsize=14, fontweight="bold")

    ax = axes[0, 0]
    ax.hist(df["remaining_runs"].astype(float), bins=30, color="#1f77b4", edgecolor="white", alpha=0.85)
    ax.set_title("Target: remaining_runs")
    ax.set_xlabel("Remaining Runs")
    ax.set_ylabel("Snapshot Count")

    ax = axes[0, 1]
    grouped = df.groupby("overs_completed")["remaining_runs"]
    overs = sorted(grouped.groups.keys())
    means = [float(grouped.get_group(o).mean()) for o in overs]
    stds = [float(grouped.get_group(o).std(ddof=1)) if len(grouped.get_group(o)) > 1 else 0.0 for o in overs]
    ax.plot(overs, means, marker="o", color="#d62728", linewidth=2, label="Mean remaining_runs")
    ax.fill_between(
        overs,
        np.array(means) - np.array(stds),
        np.array(means) + np.array(stds),
        color="#d62728",
        alpha=0.18,
        label="±1 SD",
    )
    ax.set_title("Remaining Runs by Completed Over")
    ax.set_xlabel("Overs Completed")
    ax.set_ylabel("Remaining Runs")
    ax.legend()

    ax = axes[1, 0]
    ax.hist(df["current_run_rate"].astype(float), bins=28, color="#2ca02c", edgecolor="white", alpha=0.85)
    ax.set_title("Current Run Rate")
    ax.set_xlabel("Runs per Over")
    ax.set_ylabel("Snapshot Count")

    ax = axes[1, 1]
    wkt_counts = df["wickets_lost"].astype(int).value_counts().sort_index()
    ax.bar(wkt_counts.index, wkt_counts.values, color="#ff7f0e", edgecolor="white")
    ax.set_title("Wickets Lost Distribution")
    ax.set_xlabel("Wickets Lost")
    ax.set_ylabel("Snapshot Count")

    plt.tight_layout(rect=(0, 0, 1, 0.96))
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def _plot_correlations(df: pd.DataFrame, summary: dict, out_path: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(15, 6.5))
    fig.suptitle("Development Feature Correlations with remaining_runs (2023–2025)", fontsize=14, fontweight="bold")

    top_items = list(summary["correlations_all_overs"].items())[:15][::-1]
    labels = [item[0] for item in top_items]
    values = [item[1] for item in top_items]
    colors = ["#2ca02c" if v >= 0 else "#d62728" for v in values]

    ax = axes[0]
    ax.barh(labels, values, color=colors, edgecolor="white")
    ax.axvline(0.0, color="black", linewidth=0.8)
    ax.set_title("Top 15 Features by |r| (All Overs)")
    ax.set_xlabel("Pearson r with remaining_runs")

    heat_cols = [c for c in KEY_HEATMAP_FEATURES if c in df.columns]
    corr_matrix = df[heat_cols].astype(float).corr().fillna(0.0).to_numpy()
    ax2 = axes[1]
    im = ax2.imshow(corr_matrix, cmap="coolwarm", vmin=-1.0, vmax=1.0)
    ax2.set_xticks(range(len(heat_cols)))
    ax2.set_yticks(range(len(heat_cols)))
    ax2.set_xticklabels(heat_cols, rotation=45, ha="right", fontsize=8)
    ax2.set_yticklabels(heat_cols, fontsize=8)
    ax2.set_title("Correlation Matrix (Key Features)")
    fig.colorbar(im, ax=ax2, fraction=0.046, pad=0.04)

    plt.tight_layout(rect=(0, 0, 1, 0.95))
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def _write_markdown_report(summary: dict, out_path: Path) -> None:
    lines = [
        "# CricForecast Phase 3 EDA Summary (Task 3.7)",
        "",
        "Exploratory analysis computed strictly on `development.csv` (seasons `2023`–`2025` only; `2026` excluded).",
        "",
        f"- **Rows:** {summary['row_count']:,}",
        f"- **Matches:** {summary['match_count']:,}",
        f"- **Seasons:** {summary['seasons']}",
        "",
        "## Key Distributions",
        "",
        "| Column | Mean | Std | Min | Median | Max |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for col, stats in summary["distributions"].items():
        lines.append(
            f"| `{col}` | {stats['mean']:.2f} | {stats['std']:.2f} | "
            f"{stats['min']:.2f} | {stats['median']:.2f} | {stats['max']:.2f} |"
        )

    lines.extend([
        "",
        "## Top 12 Correlations with `remaining_runs` (All Overs)",
        "",
        "| Feature | Pearson r |",
        "|---|---:|",
    ])
    for feat, r in list(summary["correlations_all_overs"].items())[:12]:
        lines.append(f"| `{feat}` | {r:+.4f} |")

    lines.extend([
        "",
        "## Top 12 Correlations with `remaining_runs` at Over 15",
        "",
        "| Feature | Pearson r (Over 15) |",
        "|---|---:|",
    ])
    for feat, r in list(summary["correlations_over_15"].items())[:12]:
        lines.append(f"| `{feat}` | {r:+.4f} |")

    lines.extend([
        "",
        "## Generated Charts",
        "",
        "- `results/eda/target_and_state_distributions.png`",
        "- `results/eda/top_feature_correlations.png`",
    ])
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_eda(
    dev_csv: Path = DEFAULT_DEV_CSV,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
) -> dict:
    """Run Task 3.7 EDA and write plots, JSON summary, and Markdown report."""
    df = load_development_dataframe(dev_csv)
    summary = compute_eda_summary(df)

    output_dir.mkdir(parents=True, exist_ok=True)
    _plot_distributions(df, output_dir / "target_and_state_distributions.png")
    _plot_correlations(df, summary, output_dir / "top_feature_correlations.png")
    (output_dir / "eda_summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    _write_markdown_report(summary, output_dir / "eda_summary.md")
    return summary


def main() -> int:
    summary = run_eda()
    print(f"EDA complete: {summary['row_count']} rows across {summary['match_count']} matches")
    print("Top 5 correlations (all overs):", list(summary["correlations_all_overs"].items())[:5])
    print("Top 5 correlations (over 15):", list(summary["correlations_over_15"].items())[:5])
    return 0


if __name__ == "__main__":
    sys.exit(main())
