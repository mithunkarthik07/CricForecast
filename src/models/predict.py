"""Production inference helper using the packaged CricForecast pipeline (Task 4.11)."""

from __future__ import annotations

from collections.abc import Mapping
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from src.features.feature_builder import build_snapshot_features
from src.features.historical_store import HistoricalStore

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_PRODUCTION_BUNDLE = ROOT_DIR / "models" / "production_model.joblib"
DEFAULT_HISTORICAL_STORE = ROOT_DIR / "models" / "historical_store.joblib"


def load_production_bundle(bundle_path: Path = DEFAULT_PRODUCTION_BUNDLE) -> dict[str, Any]:
    """Load the packaged production model bundle."""
    if not bundle_path.is_file():
        raise FileNotFoundError(
            f"Production model bundle not found at {bundle_path}. "
            "Run `python -m src.models.evaluate_and_package` to build it."
        )
    return joblib.load(bundle_path)


def predict_from_snapshot(
    snapshot: Mapping[str, Any],
    *,
    bundle: Mapping[str, Any],
    store: HistoricalStore,
    cutoff_date: str | None = None,
) -> dict[str, Any]:
    """Predict remaining runs and final score for a 14-field live/sample snapshot."""
    features_dict = build_snapshot_features(snapshot, store, cutoff_date=cutoff_date)
    feature_order: list[str] = list(bundle["feature_order"])
    vector = np.array([[float(features_dict[col]) for col in feature_order]], dtype=float)

    pipeline = bundle["pipeline"]
    raw_remaining = float(pipeline.predict(vector)[0])
    predicted_remaining = max(0.0, raw_remaining)

    current_score = float(snapshot["current_score"])
    overs_completed = int(snapshot["overs_completed"])
    run_rate_projection = (current_score * 20.0) / overs_completed

    return {
        "predicted_remaining_runs": round(predicted_remaining, 2),
        "predicted_final_score": round(current_score + predicted_remaining, 2),
        "run_rate_projection": round(run_rate_projection, 2),
        "model_version": str(bundle["model_version"]),
        "feature_order": feature_order,
        "selected_features": {col: features_dict[col] for col in feature_order},
    }
