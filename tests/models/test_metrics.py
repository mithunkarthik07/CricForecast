"""Hand-calculated unit tests for MAE, RMSE and R^2 metrics (Task 2.10)."""

import math

import pytest

from src.models.metrics import (
    evaluate_predictions,
    mean_absolute_error,
    r2_score,
    root_mean_squared_error,
)


def test_hand_calculated_metrics() -> None:
    # actual: [100, 150, 200], mean = 150
    # pred:   [110, 140, 210]
    # errors: [-10,  10, -10]
    # MAE   = (10 + 10 + 10) / 3 = 10.0
    # MSE   = (100 + 100 + 100) / 3 = 100.0 -> RMSE = 10.0
    # SS_res = 300, SS_tot = (-50)^2 + 0^2 + 50^2 = 5000
    # R^2   = 1 - 300 / 5000 = 0.94
    y_true = [100, 150, 200]
    y_pred = [110, 140, 210]

    assert mean_absolute_error(y_true, y_pred) == pytest.approx(10.0)
    assert root_mean_squared_error(y_true, y_pred) == pytest.approx(10.0)
    assert r2_score(y_true, y_pred) == pytest.approx(0.94)

    summary = evaluate_predictions(y_true, y_pred)
    assert summary == {
        "mae": pytest.approx(10.0),
        "rmse": pytest.approx(10.0),
        "r2": pytest.approx(0.94),
    }


def test_asymmetric_errors_rmse_exceeds_mae() -> None:
    # errors: [0, 0, 3] -> MAE = 1.0, RMSE = sqrt(9 / 3) = sqrt(3)
    # mean = 2, SS_res = 9, SS_tot = 1 + 0 + 1 = 2 -> R^2 = 1 - 9/2 = -3.5
    y_true = [1, 2, 3]
    y_pred = [1, 2, 0]

    assert mean_absolute_error(y_true, y_pred) == pytest.approx(1.0)
    assert root_mean_squared_error(y_true, y_pred) == pytest.approx(math.sqrt(3.0))
    assert r2_score(y_true, y_pred) == pytest.approx(-3.5)


def test_perfect_predictions() -> None:
    y_true = [145.0, 182.0, 212.0]
    assert evaluate_predictions(y_true, y_true) == {
        "mae": pytest.approx(0.0),
        "rmse": pytest.approx(0.0),
        "r2": pytest.approx(1.0),
    }


def test_validation_errors() -> None:
    with pytest.raises(ValueError, match="same length"):
        mean_absolute_error([100, 150], [100])
    with pytest.raises(ValueError, match="not be empty"):
        root_mean_squared_error([], [])
    with pytest.raises(ValueError, match="constant"):
        r2_score([150, 150, 150], [150, 160, 140])
