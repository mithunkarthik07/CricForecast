"""Pydantic request and response schemas for the CricForecast FastAPI backend."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, model_validator

from src.data.normalise import UNKNOWN_BATTER, normalise_player, normalise_team


class PredictRequest(BaseModel):
    """14 shared match-state and batter inputs for first-innings score prediction."""

    batting_team: str = Field(..., min_length=1)
    bowling_team: str = Field(..., min_length=1)
    venue: str = Field(..., min_length=1)
    overs_completed: int
    current_score: int
    wickets_lost: int
    batter_a: str = Field(..., min_length=1)
    runs_a: int
    balls_a: int
    batter_b: str = Field(..., min_length=1)
    runs_b: int
    balls_b: int
    last_5_runs: int
    last_5_wickets: int

    @model_validator(mode="after")
    def validate_match_rules(self) -> PredictRequest:
        """Enforce domain validation rules with clear field-level messages (Task 5.12)."""
        bat_team = normalise_team(self.batting_team)
        bowl_team = normalise_team(self.bowling_team)
        if not bat_team:
            raise ValueError("batting_team: Batting team is required.")
        if not bowl_team:
            raise ValueError("bowling_team: Bowling team is required.")
        if bat_team == bowl_team:
            raise ValueError("bowling_team: Bowling team must be different from batting team.")

        if self.overs_completed == 20:
            raise ValueError(
                "overs_completed: Completed overs must be between 1 and 19 "
                "(20 overs means innings finished)."
            )
        if self.overs_completed < 1 or self.overs_completed > 19:
            raise ValueError("overs_completed: Completed overs must be between 1 and 19.")

        if self.wickets_lost == 10:
            raise ValueError(
                "wickets_lost: Wickets lost must be between 0 and 9 "
                "(10 wickets means innings finished)."
            )
        if self.wickets_lost < 0 or self.wickets_lost > 9:
            raise ValueError("wickets_lost: Wickets lost must be between 0 and 9.")

        non_negative_fields = (
            ("current_score", self.current_score),
            ("runs_a", self.runs_a),
            ("balls_a", self.balls_a),
            ("runs_b", self.runs_b),
            ("balls_b", self.balls_b),
            ("last_5_runs", self.last_5_runs),
            ("last_5_wickets", self.last_5_wickets),
        )
        for field_name, val in non_negative_fields:
            if val < 0:
                raise ValueError(f"{field_name}: Value must be 0 or greater.")

        if self.last_5_runs > self.current_score:
            raise ValueError("last_5_runs: Last 5 overs runs cannot exceed current score.")
        if self.last_5_wickets > self.wickets_lost:
            raise ValueError(
                "last_5_wickets: Last 5 overs wickets cannot exceed total wickets lost."
            )

        ba = normalise_player(self.batter_a)
        bb = normalise_player(self.batter_b)
        if ba != UNKNOWN_BATTER and bb != UNKNOWN_BATTER and ba == bb:
            raise ValueError(
                "batter_b: Batter B must be different from Batter A unless marked Unknown."
            )

        return self


class PredictResponse(BaseModel):
    """Forecast payload returned by POST /predict (Task 5.13)."""

    predicted_remaining_runs: float
    predicted_final_score: float
    run_rate_projection: float
    difference_vs_run_rate: float
    model_version: str
    warnings: list[str] = Field(default_factory=list)
    fallback_warnings: list[str] = Field(default_factory=list)


class HealthResponse(BaseModel):
    """Liveness and model status returned by GET /health."""

    status: str
    model_loaded: bool
    model_version: str
    cutoff_date: str


class OptionsResponse(BaseModel):
    """Canonical fixture and player dropdown options returned by GET /options."""

    teams: list[str]
    venues: list[str]
    players: list[str]
    unknown_batter_label: str = UNKNOWN_BATTER


class AnalyticsResponse(BaseModel):
    """Read-only development EDA and availability statistics (Task 5.14)."""

    dataset_scope: str
    row_count: int
    match_count: int
    distributions: dict[str, Any]
    top_correlations_all_overs: dict[str, float]
    top_correlations_over_15: dict[str, float]
    availability_audit: dict[str, Any]
    feature_group_comparison: dict[str, Any]
    filtered_summary: dict[str, Any] | None = None


class EvaluationResponse(BaseModel):
    """Read-only validation, held-out 2026 test, and refit metadata (Task 5.14)."""

    model_version: str
    validation: dict[str, Any]
    held_out_test_2026: dict[str, Any]
    production_refit: dict[str, Any]
