# CricForecast Phase 4 Validation & Model Selection Report (Tasks 4.4–4.8)

Evaluated strictly on chronological development folds (`2023 -> 2024` and `2023–2024 -> 2025`).
Held-out `2026` data remained sealed throughout all tuning and selection.

- **Random seed:** `42`
- **Versions:** `scikit-learn==1.9.1`, `xgboost==3.2.0`
- **Total grid trials evaluated:** `188`

## Validation Fold Sizes

| Fold | Train Seasons | Eval Season | Train Matches / Rows | Eval Matches / Rows |
|---|---|---|---:|---:|
| `validation_a_2024` | 2023 | 2024 | 73 / 1,385 | 70 / 1,327 |
| `validation_b_2025` | 2023, 2024 | 2025 | 143 / 2,712 | 72 / 1,355 |

## Best Model per Family (2-Fold Mean)

| Model Family | Stage | Feats | Mean MAE | Mean RMSE | Mean R² (Rem) | Mean R² (Total) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `run_rate_baseline` | `none` | 0 | **25.98** | 37.61 | 0.550 | -0.056 | 29.98 | 22.00 | 14.48 | 5.48 |
| `linear_regression` | `stage_1_match_state` | 10 | **16.85** | 22.85 | 0.834 | 0.610 | 21.78 | 16.52 | 9.93 | 8.02 |
| `knn` | `stage_1_match_state` | 10 | **17.61** | 23.50 | 0.824 | 0.588 | 21.56 | 15.75 | 11.64 | 11.82 |
| `random_forest` | `stage_1_match_state` | 10 | **16.95** | 23.17 | 0.829 | 0.599 | 22.16 | 17.05 | 10.37 | 5.00 |
| `xgboost` | `stage_1_match_state` | 10 | **16.73** | 22.96 | 0.832 | 0.607 | 22.36 | 16.14 | 10.16 | 5.54 |

## Staged Feature Ablation Summary (Best Tuned MAE per Stage & Family)

| Stage | Feats | Linear | KNN | Random Forest | XGBoost |
|---|---:|---:|---:|---:|---:|
| `stage_1_match_state` | 10 | 16.85 | 17.61 | 16.95 | 16.73 |
| `stage_2_plus_batters` | 49 | 17.83 | 23.76 | 17.63 | 18.15 |
| `stage_3_plus_team_opposition` | 56 | 18.21 | 21.61 | 17.55 | 17.67 |
| `stage_4_all_features_plus_venue` | 59 | 18.22 | 21.18 | 17.35 | 17.54 |

## Selected Pipeline (Frozen Prior to 2026 Testing)

- **Model family:** `xgboost`
- **Feature stage:** `stage_1_match_state` (`10` features)
- **Hyperparameters:** `{"n_estimators": 200, "max_depth": 4, "learning_rate": 0.03, "subsample": 0.9, "colsample_bytree": 0.9}`
- **2-Fold Mean MAE:** `16.73` runs (`RMSE=22.96`, `R²_rem=0.832`, `R²_total=0.607`)

## Chart

- `results/models/validation_comparison.png`
