# CricForecast Phase 4 Validation & Model Selection Report (Tasks 4.4–4.8)

Evaluated strictly on chronological development folds (`2023 -> 2024` and `2023–2024 -> 2025`).
Held-out `2026` data remained sealed throughout all tuning and selection.

- **Random seed:** `42`
- **Versions:** `scikit-learn==1.9.1`, `xgboost==3.2.0`
- **Total grid trials evaluated:** `235`

## Validation Fold Sizes

| Fold | Train Seasons | Eval Season | Train Matches / Rows | Eval Matches / Rows |
|---|---|---|---:|---:|
| `validation_a_2024` | 2023 | 2024 | 73 / 1,385 | 70 / 1,327 |
| `validation_b_2025` | 2023, 2024 | 2025 | 143 / 2,712 | 72 / 1,355 |

## Best Model per Family (2-Fold Mean)

| Model Family | Stage | Feats | Mean MAE | Mean RMSE | Mean R² (Rem) | Mean R² (Total) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `run_rate_baseline` | `none` | 0 | **25.98** | 37.61 | 0.550 | -0.056 | 29.98 | 22.00 | 14.48 | 5.48 |
| `linear_regression` | `stage_1_match_state` | 7 | **16.93** | 22.98 | 0.832 | 0.605 | 21.65 | 16.59 | 10.16 | 7.65 |
| `knn` | `stage_1_match_state` | 7 | **17.24** | 23.31 | 0.827 | 0.594 | 21.63 | 16.18 | 10.99 | 8.54 |
| `random_forest` | `stage_1_match_state` | 7 | **16.97** | 23.16 | 0.829 | 0.600 | 22.39 | 17.11 | 10.35 | 4.92 |
| `xgboost` | `stage_1_match_state` | 7 | **16.64** | 22.86 | 0.834 | 0.610 | 22.15 | 15.74 | 9.79 | 5.22 |

## Staged Feature Ablation Summary (Best Tuned MAE per Stage & Family)

| Stage | Feats | Linear | KNN | Random Forest | XGBoost |
|---|---:|---:|---:|---:|---:|
| `stage_1_match_state` | 7 | 16.93 | 17.24 | 16.97 | 16.64 |
| `stage_2_plus_batters_and_settled` | 60 | 18.07 | 25.39 | 17.68 | 18.21 |
| `stage_3_plus_partnership_team_opp` | 74 | 18.66 | 23.19 | 17.57 | 17.56 |
| `stage_4_plus_enhanced_venue` | 81 | 18.83 | 22.18 | 17.53 | 17.63 |
| `stage_5_plus_interactions` | 87 | 19.01 | 21.44 | 17.52 | 17.69 |

## Selected Pipeline (Frozen Prior to 2026 Testing)

- **Model family:** `xgboost`
- **Feature stage:** `stage_1_match_state` (`7` features)
- **Hyperparameters:** `{"n_estimators": 100, "max_depth": 4, "learning_rate": 0.06, "subsample": 0.9, "colsample_bytree": 0.9}`
- **2-Fold Mean MAE:** `16.64` runs (`RMSE=22.86`, `R²_rem=0.834`, `R²_total=0.610`)

## Chart

- `results/models/validation_comparison.png`
