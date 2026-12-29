# CricForecast FastAPI Specification (Tasks 5.10–5.14)

Contract for the FastAPI backend (`backend/`) consumed by the React frontend (`frontend/`). Vignesh can mock these exact payloads while `backend/` is implemented.

Base URL (local dev): `http://127.0.0.1:8000`

---

## 1. `GET /health`

Checks API liveness and whether the packaged production model bundle (`models/production_model.joblib`) is loaded.

### `200 OK` (Ready)
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "cricforecast-xgb-v1.0.0",
  "cutoff_date": "2026-05-31"
}
```

### `503 Service Unavailable` (Model Missing / Not Loaded)
```json
{
  "detail": {
    "code": "MODEL_UNAVAILABLE",
    "message": "Production model bundle is not loaded. Run `python -m src.models.evaluate_and_package`."
  }
}
```

---

## 2. `GET /options`

Returns canonical selector options (`teams`, `venues`, `players`) plus the `"Unknown"` batter sentinel so the frontend stays aligned with training normalisation (`src/data/normalise.py`).

### `200 OK`
```json
{
  "teams": [
    "Chennai Super Kings",
    "Delhi Capitals",
    "Gujarat Titans",
    "Kolkata Knight Riders",
    "Lucknow Super Giants",
    "Mumbai Indians",
    "Punjab Kings",
    "Rajasthan Royals",
    "Royal Challengers Bengaluru",
    "Sunrisers Hyderabad"
  ],
  "venues": [
    "Arun Jaitley Stadium",
    "Eden Gardens, Kolkata",
    "M. Chinnaswamy Stadium",
    "Wankhede Stadium, Mumbai"
  ],
  "players": [
    "MS Dhoni",
    "RD Gaikwad",
    "V Kohli"
  ],
  "unknown_batter_label": "Unknown"
}
```

---

## 3. `POST /predict`

Accepts the **14 agreed prediction inputs** and returns the ML forecast, clamped remaining runs, run-rate baseline, signed difference, model version, and any fallback warnings.

### Request Body
```json
{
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
  "last_5_wickets": 1
}
```

### `200 OK`
```json
{
  "predicted_remaining_runs": 64.25,
  "predicted_final_score": 214.25,
  "run_rate_projection": 200.0,
  "difference_vs_run_rate": 14.25,
  "model_version": "cricforecast-xgb-v1.0.0",
  "warnings": []
}
```

If `"Unknown"` or a player without prior IPL history is supplied:
```json
{
  "predicted_remaining_runs": 58.1,
  "predicted_final_score": 208.1,
  "run_rate_projection": 200.0,
  "difference_vs_run_rate": 8.1,
  "model_version": "cricforecast-xgb-v1.0.0",
  "warnings": [
    "batter_b ('Unknown') has no prior IPL history; default fallback priors applied."
  ]
}
```

### `422 Unprocessable Entity` (Field-Level Validation Error)
Rejects: identical teams, duplicate known batters, `overs_completed` outside `1..19`, `wickets_lost` outside `0..9`, negative numbers, `last_5_runs > current_score`, `last_5_wickets > wickets_lost`.

```json
{
  "detail": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid match state inputs.",
    "field_errors": {
      "bowling_team": "Bowling team must be different from batting team.",
      "last_5_runs": "Last 5 overs runs cannot exceed current score."
    }
  }
}
```

### `503 Service Unavailable`
Returned if the model bundle cannot be loaded.

---

## 4. `GET /analytics`

Read-only endpoint returning EDA summaries, feature availability audit metadata, and feature-group validation comparison (`development.csv`, `2023–2025` only, strictly excluding `2026`). Supports optional query filters `?team=...&venue=...`.

### `200 OK`
```json
{
  "dataset_scope": "development_2023_2025",
  "row_count": 4067,
  "match_count": 215,
  "distributions": {},
  "top_correlations_all_overs": {},
  "top_correlations_over_15": {},
  "availability_audit": {},
  "feature_group_comparison": {},
  "filtered_summary": null
}
```

---

## 5. `GET /evaluation`

Read-only endpoint returning versioned **validation** (`2024` & `2025` folds) and **held-out 2026 test** evaluation reports alongside the **2023–2026 production refit** manifest, explicitly separating held-out scores from the refit.

### `200 OK`
```json
{
  "model_version": "cricforecast-xgb-v1.0.0",
  "validation": {
    "label": "Chronological Validation Folds (2024 & 2025)",
    "selected_pipeline": {},
    "best_by_family": {},
    "baseline": {}
  },
  "held_out_test_2026": {
    "label": "Locked 2023-2025 Model Evaluated Once on Held-Out 2026",
    "ml_model": {},
    "run_rate_baseline": {},
    "phase_breakdown": {},
    "error_distribution": {}
  },
  "production_refit": {
    "label": "2023-2026 Production Refit (No Held-Out Scores Attributed)",
    "manifest": {}
  }
}
```
