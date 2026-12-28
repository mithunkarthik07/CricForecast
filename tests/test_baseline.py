"""Unit tests for the run-rate baseline predictor (Task 1.5)."""

import pytest

from src.baseline import predict_final_score, predict_remaining_runs


def test_standard_projection_150_for_3_after_15_overs() -> None:
    assert predict_final_score(current_score=150, overs_completed=15, wickets_lost=3) == pytest.approx(999.0)
    assert predict_remaining_runs(current_score=150, overs_completed=15, wickets_lost=3) == pytest.approx(50.0)


def test_zero_runs_returns_zero_projection() -> None:
    assert predict_final_score(current_score=0, overs_completed=1, wickets_lost=0) == 0.0
    assert predict_remaining_runs(current_score=0, overs_completed=5, wickets_lost=2) == 0.0


@pytest.mark.parametrize("invalid_overs", [0, -1, -15, 21, 25])
def test_invalid_overs_raise_value_error(invalid_overs: int) -> None:
    with pytest.raises(ValueError, match="overs_completed"):
        predict_final_score(current_score=50, overs_completed=invalid_overs, wickets_lost=1)


def test_finished_innings_20_overs_raises_value_error() -> None:
    with pytest.raises(ValueError, match="already finished"):
        predict_final_score(current_score=180, overs_completed=20, wickets_lost=6)


def test_finished_innings_all_out_raises_value_error() -> None:
    with pytest.raises(ValueError, match="already finished"):
        predict_final_score(current_score=120, overs_completed=16, wickets_lost=10)


def test_negative_score_raises_value_error() -> None:
    with pytest.raises(ValueError, match="current_score"):
        predict_final_score(current_score=-10, overs_completed=5, wickets_lost=0)


@pytest.mark.parametrize("invalid_wickets", [-1, 11])
def test_invalid_wickets_raise_value_error(invalid_wickets: int) -> None:
    with pytest.raises(ValueError, match="wickets_lost"):
        predict_final_score(current_score=40, overs_completed=5, wickets_lost=invalid_wickets)
