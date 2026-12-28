"""Run-rate baseline predictor for IPL first-innings final scores."""

from __future__ import annotations

TOTAL_OVERS = 20
ALL_OUT_WICKETS = 10


def _validate_match_state(
    current_score: int,
    overs_completed: int,
    wickets_lost: int,
) -> None:
    """Validate match state inputs for an in-progress standard T20 first innings."""
    if isinstance(current_score, bool) or not isinstance(current_score, int):
        raise ValueError("current_score must be an integer")
    if isinstance(overs_completed, bool) or not isinstance(overs_completed, int):
        raise ValueError("overs_completed must be an integer")
    if isinstance(wickets_lost, bool) or not isinstance(wickets_lost, int):
        raise ValueError("wickets_lost must be an integer")

    if current_score < 0:
        raise ValueError("current_score must be non-negative")
    if wickets_lost < 0 or wickets_lost > ALL_OUT_WICKETS:
        raise ValueError(f"wickets_lost must be between 0 and {ALL_OUT_WICKETS}")
    if overs_completed <= 0 or overs_completed > TOTAL_OVERS:
        raise ValueError(f"overs_completed must be between 1 and {TOTAL_OVERS}")

    if overs_completed == TOTAL_OVERS:
        raise ValueError("Innings is already finished: 20 overs completed")
    if wickets_lost == ALL_OUT_WICKETS:
        raise ValueError("Innings is already finished: team is all out")


def predict_final_score(
    current_score: int,
    overs_completed: int,
    wickets_lost: int = 0,
) -> float:
    """Project the final first-innings total using the current run rate.

    Formula: current_score * 20 / overs_completed
    """
    _validate_match_state(current_score, overs_completed, wickets_lost)
    return (current_score * TOTAL_OVERS) / overs_completed


def predict_remaining_runs(
    current_score: int,
    overs_completed: int,
    wickets_lost: int = 0,
) -> float:
    """Project remaining runs from the current run-rate baseline."""
    projected_total = predict_final_score(current_score, overs_completed, wickets_lost)
    return max(0.0, projected_total - current_score)
