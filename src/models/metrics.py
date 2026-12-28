"""Regression evaluation metrics for IPL first-innings score forecasts (Task 2.10)."""

from __future__ import annotations

import math
from collections.abc import Sequence


def _validate_pairs(y_true: Sequence[float], y_pred: Sequence[float]) -> tuple[list[float], list[float]]:
    if len(y_true) != len(y_pred):
        raise ValueError(
            f"y_true and y_pred must have the same length (got {len(y_true)} and {len(y_pred)})"
        )
    if len(y_true) == 0:
        raise ValueError("y_true and y_pred must not be empty")
    return [float(y) for y in y_true], [float(y) for y in y_pred]


def mean_absolute_error(y_true: Sequence[float], y_pred: Sequence[float]) -> float:
    """Compute Mean Absolute Error (MAE)."""
    actual, predicted = _validate_pairs(y_true, y_pred)
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)


def root_mean_squared_error(y_true: Sequence[float], y_pred: Sequence[float]) -> float:
    """Compute Root Mean Squared Error (RMSE)."""
    actual, predicted = _validate_pairs(y_true, y_pred)
    mse = sum((a - p) ** 2 for a, p in zip(actual, predicted)) / len(actual)
    return math.sqrt(mse)


def r2_score(y_true: Sequence[float], y_pred: Sequence[float]) -> float:
    """Compute coefficient of determination (R^2).

    Raises ValueError if the target variance is zero (constant y_true) and
    fewer than two distinct values exist, matching an undefined R^2 denominator.
    """
    actual, predicted = _validate_pairs(y_true, y_pred)
    mean_actual = sum(actual) / len(actual)
    ss_res = sum((a - p) ** 2 for a, p in zip(actual, predicted))
    ss_tot = sum((a - mean_actual) ** 2 for a in actual)
    if ss_tot == 0.0:
        raise ValueError("R^2 is undefined when y_true is constant")
    return 1.0 - (ss_res / ss_tot)


def evaluate_predictions(y_true: Sequence[float], y_pred: Sequence[float]) -> dict[str, float]:
    """Return MAE, RMSE and R^2 for a set of predictions."""
    return {
        "mae": mean_absolute_error(y_true, y_pred),
        "rmse": root_mean_squared_error(y_true, y_pred),
        "r2": r2_score(y_true, y_pred),
    }
