"""Backend service layer loading packaged model, options, and evaluation reports."""

from __future__ import annotations

import csv
import json
import zipfile
from datetime import date
from pathlib import Path
from typing import Any

import joblib

from backend.schemas import PredictRequest, PredictResponse
from src.data.normalise import UNKNOWN_BATTER, normalise_player, normalise_team, normalise_venue
from src.features.historical_store import HistoricalStore
from src.models.predict import predict_from_snapshot

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_MODEL_PATH = ROOT_DIR / "models" / "production_model.joblib"
DEFAULT_STORE_PATH = ROOT_DIR / "models" / "historical_store.joblib"
DEFAULT_FILTERED_ZIP = ROOT_DIR / "data" / "raw" / "ipl_2023_2026.zip"
DEFAULT_PROCESSED_DIR = ROOT_DIR / "data" / "processed"
DEFAULT_RESULTS_DIR = ROOT_DIR / "results"


class ModelUnavailableError(RuntimeError):
    """Raised when the packaged production model artifact is missing or unloaded."""


class CricForecastService:
    """Encapsulates model inference, selector options, and read-only reports."""

    def __init__(
        self,
        *,
        model_path: Path = DEFAULT_MODEL_PATH,
        store_path: Path = DEFAULT_STORE_PATH,
        filtered_zip: Path = DEFAULT_FILTERED_ZIP,
        processed_dir: Path = DEFAULT_PROCESSED_DIR,
        results_dir: Path = DEFAULT_RESULTS_DIR,
        bundle: dict[str, Any] | None = None,
        store: HistoricalStore | None = None,
    ) -> None:
        self.model_path = model_path
        self.store_path = store_path
        self.filtered_zip = filtered_zip
        self.processed_dir = processed_dir
        self.results_dir = results_dir

        self._bundle: dict[str, Any] | None = bundle
        self._store: HistoricalStore | None = store
        self._options_cache: dict[str, Any] | None = None

        if self._bundle is None and self.model_path.is_file():
            self._bundle = joblib.load(self.model_path)

        if self._store is None:
            if self.store_path.is_file():
                self._store = joblib.load(self.store_path)
            elif (self.processed_dir / "all_deliveries.csv").is_file():
                self._store = HistoricalStore.from_csv(self.processed_dir / "all_deliveries.csv")
            else:
                self._store = HistoricalStore.from_deliveries([])

    @property
    def is_ready(self) -> bool:
        """Return True if the packaged production model bundle is loaded."""
        return self._bundle is not None

    def get_health(self) -> dict[str, Any]:
        """Return health payload or raise ModelUnavailableError if bundle is missing."""
        if self._bundle is None:
            raise ModelUnavailableError(
                "Production model bundle is not loaded. "
                "Run `python -m src.models.evaluate_and_package`."
            )
        return {
            "status": "ok",
            "model_loaded": True,
            "model_version": str(self._bundle["model_version"]),
            "cutoff_date": str(self._bundle.get("cutoff_date", "")),
        }

    def get_options(self) -> dict[str, Any]:
        """Return canonical teams, venues, and players extracted from the 2023-2026 ZIP."""
        if self._options_cache is not None:
            return self._options_cache

        teams: set[str] = set()
        venues: set[str] = set()
        players: set[str] = set()

        if self.filtered_zip.is_file():
            with zipfile.ZipFile(self.filtered_zip, "r") as zf:
                for name in zf.namelist():
                    if not name.endswith(".json"):
                        continue
                    info = json.loads(zf.read(name).decode("utf-8")).get("info", {})
                    for team in info.get("teams", []):
                        norm = normalise_team(str(team))
                        if norm:
                            teams.add(norm)
                    venue = normalise_venue(str(info.get("venue", "")))
                    if venue:
                        venues.add(venue)
                    for player_list in info.get("players", {}).values():
                        for player in player_list:
                            norm_p = normalise_player(str(player))
                            if norm_p and norm_p != UNKNOWN_BATTER:
                                players.add(norm_p)

        self._options_cache = {
            "teams": sorted(teams),
            "venues": sorted(venues),
            "players": sorted(players),
            "unknown_batter_label": UNKNOWN_BATTER,
        }
        return self._options_cache

    def predict(self, payload: PredictRequest) -> PredictResponse:
        """Run production inference on 14 validated match inputs."""
        if self._bundle is None:
            raise ModelUnavailableError(
                "Production model bundle is not loaded. "
                "Run `python -m src.models.evaluate_and_package`."
            )

        assert self._store is not None
        snapshot = {
            "batting_team": normalise_team(payload.batting_team),
            "bowling_team": normalise_team(payload.bowling_team),
            "venue": normalise_venue(payload.venue),
            "overs_completed": payload.overs_completed,
            "current_score": payload.current_score,
            "wickets_lost": payload.wickets_lost,
            "batter_a": normalise_player(payload.batter_a),
            "runs_a": payload.runs_a,
            "balls_a": payload.balls_a,
            "batter_b": normalise_player(payload.batter_b),
            "runs_b": payload.runs_b,
            "balls_b": payload.balls_b,
            "last_5_runs": payload.last_5_runs,
            "last_5_wickets": payload.last_5_wickets,
        }

        warnings: list[str] = []
        for slot in ("batter_a", "batter_b"):
            batter_name = str(snapshot[slot])
            if batter_name == UNKNOWN_BATTER:
                warnings.append(
                    f"{slot} ('{UNKNOWN_BATTER}') has no prior IPL history; "
                    "default fallback priors applied."
                )
            elif batter_name not in self._store._batter_records:
                warnings.append(
                    f"{slot} ('{batter_name}') was not found in historical records; "
                    "default fallback priors applied."
                )

        if not self._store._innings:
            warnings.append(
                "Historical lookup store is empty; league fallback priors applied where needed."
            )

        cutoff = date.today().isoformat()
        bundle_cutoff = str(self._bundle.get("cutoff_date", ""))
        if bundle_cutoff and cutoff <= bundle_cutoff:
            cutoff = "9999-12-31"

        result = predict_from_snapshot(
            snapshot,
            bundle=self._bundle,
            store=self._store,
            cutoff_date=cutoff,
        )
        diff = round(result["predicted_final_score"] - result["run_rate_projection"], 2)

        return PredictResponse(
            predicted_remaining_runs=result["predicted_remaining_runs"],
            predicted_final_score=result["predicted_final_score"],
            run_rate_projection=result["run_rate_projection"],
            difference_vs_run_rate=diff,
            model_version=result["model_version"],
            warnings=warnings,
            fallback_warnings=warnings,
        )

    def _read_json_if_exists(self, path: Path) -> dict[str, Any]:
        if not path.is_file():
            return {}
        return json.loads(path.read_text(encoding="utf-8"))

    def get_analytics(
        self,
        *,
        team: str | None = None,
        venue: str | None = None,
    ) -> dict[str, Any]:
        """Return versioned development EDA summaries with optional team/venue filter."""
        eda = self._read_json_if_exists(self.results_dir / "eda" / "eda_summary.json")
        audit = self._read_json_if_exists(self.results_dir / "eda" / "availability_audit.json")
        comp = self._read_json_if_exists(self.results_dir / "eda" / "feature_group_comparison.json")

        filtered_summary: dict[str, Any] | None = None
        if team or venue:
            norm_team = normalise_team(team) if team else None
            norm_venue = normalise_venue(venue) if venue else None
            dev_snap_path = self.processed_dir / "over_snapshots_dev.csv"
            matched_matches: dict[str, int] = {}
            matched_rows = 0
            if dev_snap_path.is_file():
                with dev_snap_path.open("r", newline="", encoding="utf-8") as fh:
                    for row in csv.DictReader(fh):
                        if str(row.get("season", "")).strip() == "2026":
                            continue
                        if norm_team and row.get("batting_team") != norm_team:
                            continue
                        if norm_venue and row.get("venue") != norm_venue:
                            continue
                        matched_rows += 1
                        matched_matches[str(row["match_id"])] = int(row["final_score"])
            avg_score = (
                round(sum(matched_matches.values()) / len(matched_matches), 2)
                if matched_matches
                else None
            )
            filtered_summary = {
                "batting_team": norm_team,
                "venue": norm_venue,
                "matches": len(matched_matches),
                "snapshots": matched_rows,
                "avg_first_innings_score": avg_score,
                "data_available": dev_snap_path.is_file(),
            }

        corr_all = dict(list(eda.get("correlations_all_overs", {}).items())[:15])
        corr_15 = dict(list(eda.get("correlations_over_15", {}).items())[:15])

        return {
            "dataset_scope": "development_2023_2025",
            "row_count": int(eda.get("row_count", 0)),
            "match_count": int(eda.get("match_count", 0)),
            "distributions": eda.get("distributions", {}),
            "top_correlations_all_overs": corr_all,
            "top_correlations_over_15": corr_15,
            "availability_audit": audit,
            "feature_group_comparison": comp,
            "filtered_summary": filtered_summary,
        }

    def get_evaluation(self) -> dict[str, Any]:
        """Return clearly labeled validation, locked 2026 test, and refit metadata."""
        val = self._read_json_if_exists(self.results_dir / "models" / "validation_summary.json")
        test_2026 = self._read_json_if_exists(self.results_dir / "models" / "test_2026_report.json")
        manifest = self._read_json_if_exists(self.results_dir / "models" / "production_manifest.json")

        return {
            "model_version": str(manifest.get("model_version", "unknown")),
            "validation": {
                "label": "Chronological Validation Folds (2024 & 2025; 2026 Sealed)",
                "random_seed": val.get("random_seed"),
                "validation_folds": val.get("validation_folds", {}),
                "baseline": val.get("baseline", {}),
                "best_by_family": val.get("best_by_family", {}),
                "selected_pipeline": val.get("selected_pipeline", {}),
            },
            "held_out_test_2026": {
                "label": "Locked 2023-2025 Model Evaluated Once on Held-Out 2026",
                "train_dataset": test_2026.get("train_dataset", {}),
                "test_dataset": test_2026.get("test_dataset", {}),
                "ml_model": test_2026.get("ml_model", {}),
                "run_rate_baseline": test_2026.get("run_rate_baseline", {}),
                "mae_improvement_vs_baseline": test_2026.get("mae_improvement_vs_baseline"),
                "error_distribution": test_2026.get("error_distribution", {}),
                "phase_breakdown": test_2026.get("phase_breakdown", {}),
            },
            "production_refit": {
                "label": "2023-2026 Production Refit (No Held-Out Scores Attributed)",
                "manifest": manifest,
            },
        }
