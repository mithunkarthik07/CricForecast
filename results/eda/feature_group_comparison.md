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
| `plus_batter_history_form` | 49 | 19.38 | 16.15 | **17.76** | 13.95 | 8.66 | **11.31** |
| `plus_team_opposition` | 56 | 19.21 | 16.72 | **17.96** | 13.06 | 10.14 | **11.60** |
| `all_features_plus_venue` | 59 | 19.16 | 16.74 | **17.95** | 12.83 | 9.94 | **11.39** |

## Chart

- `results/eda/feature_group_comparison.png`
