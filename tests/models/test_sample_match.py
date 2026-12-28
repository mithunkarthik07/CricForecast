"""Synthetic sample match test for the run-rate baseline (Task 2.8)."""

import pytest

from src.baseline import predict_final_score, predict_remaining_runs

AGREED_INPUT_FIELDS = (
    "batting_team",
    "bowling_team",
    "venue",
    "overs_completed",
    "current_score",
    "wickets_lost",
    "batter_a",
    "runs_a",
    "balls_a",
    "batter_b",
    "runs_b",
    "balls_b",
    "last_5_runs",
    "last_5_wickets",
)


def make_sample_match() -> dict:
    """Return a synthetic IPL first-innings snapshot using the 14 agreed fields."""
    return {
        "batting_team": "Royal Challengers Bengaluru",
        "bowling_team": "Chennai Super Kings",
        "venue": "M. Chinnaswamy Stadium",
        "overs_completed": 15,
        "current_score": 150,
        "wickets_lost": 3,
        "batter_a": "Virat Kohli",
        "runs_a": 78,
        "balls_a": 45,
        "batter_b": "Tim David",
        "runs_b": 24,
        "balls_b": 12,
        "last_5_runs": 52,
        "last_5_wickets": 1,
    }


def test_sample_match_contains_exact_14_agreed_fields() -> None:
    sample = make_sample_match()
    assert tuple(sample.keys()) == AGREED_INPUT_FIELDS
    assert len(sample) == 14


def test_sample_match_constraints() -> None:
    sample = make_sample_match()
    assert sample["batting_team"] != sample["bowling_team"]
    assert 1 <= sample["overs_completed"] <= 19
    assert 0 <= sample["wickets_lost"] <= 9
    assert 0 <= sample["last_5_runs"] <= sample["current_score"]
    assert 0 <= sample["last_5_wickets"] <= sample["wickets_lost"]


def test_sample_match_150_for_3_after_15_overs_projects_to_200() -> None:
    sample = make_sample_match()
    projected_total = predict_final_score(
        current_score=sample["current_score"],
        overs_completed=sample["overs_completed"],
        wickets_lost=sample["wickets_lost"],
    )
    remaining_runs = predict_remaining_runs(
        current_score=sample["current_score"],
        overs_completed=sample["overs_completed"],
        wickets_lost=sample["wickets_lost"],
    )
    assert projected_total == pytest.approx(200.0)
    assert remaining_runs == pytest.approx(50.0)
