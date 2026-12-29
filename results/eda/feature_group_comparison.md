# CricForecast Phase 3 Feature Group Comparison (Task 3.9)

Simple regression comparison evaluated strictly on chronological development validation folds
(`Validation A: 2023 -> 2024` and `Validation B: 2023–2024 -> 2025`). Held-out `2026` data is untouched.

- **Model:** Ridge(alpha=10.0) with median imputation & StandardScaler (2026 excluded)
- **Best group (all overs):** `match_state`
- **Best group (over 15):** `match_state`

| Feature Group | Features | Val A All MAE | Val B All MAE | Mean All MAE | Val A O15 MAE | Val B O15 MAE | Mean O15 MAE |
|---|---:|---:|---:|---:|---:|---:|---:|
| `baseline_run_rate` | 0 | 27.40 | 24.55 | **25.98** | 14.44 | 14.52 | **14.48** |
| `match_state` | 10 | 17.85 | 15.86 | **16.86** | 10.68 | 9.01 | **9.84** |
| `match_state_plus_live_batters` | 18 | 18.23 | 15.87 | **17.05** | 11.70 | 8.69 | **10.20** |
| `plus_batter_history_form` | 67 | 19.55 | 16.33 | **17.94** | 14.13 | 9.52 | **11.83** |
| `plus_team_opposition` | 77 | 19.67 | 16.89 | **18.28** | 13.52 | 10.54 | **12.03** |
| `all_features_plus_venue` | 90 | 20.13 | 17.02 | **18.57** | 12.88 | 10.74 | **11.81** |

## Chart

- `results/eda/feature_group_comparison.png`
