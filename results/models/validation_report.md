# CricForecast Phase 4 Validation & Model Selection Report (Tasks 4.4–4.8)

Evaluated strictly on chronological development folds (`2023 -> 2024` and `2023–2024 -> 2025`).
Held-out `2026` data remained sealed throughout all tuning and selection.

- **Random seed:** `42`
- **Versions:** `scikit-learn==1.9.1`, `xgboost==3.2.0`
- **Total grid trials evaluated:** `330`

## Validation Fold Sizes

| Fold | Train Seasons | Eval Season | Train Matches / Rows | Eval Matches / Rows |
|---|---|---|---:|---:|
| `validation_a_2024` | 2023 | 2024 | 73 / 1,385 | 70 / 1,327 |
| `validation_b_2025` | 2023, 2024 | 2025 | 143 / 2,712 | 72 / 1,355 |

## Best Model per Family (2-Fold Mean)

| Model Family | Stage | Feats | Mean MAE | Mean RMSE | Mean R² (Rem) | Mean R² (Total) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `run_rate_baseline` | `none` | 0 | **25.98** | 37.61 | 0.550 | -0.056 | 29.98 | 22.00 | 14.48 | 5.48 |
| `linear_regression` | `stage_2_curated_domain` | 14 | **16.79** | 22.50 | 0.839 | 0.622 | 21.10 | 16.40 | 9.88 | 7.39 |
| `knn` | `stage_2_curated_domain` | 14 | **17.22** | 23.06 | 0.831 | 0.604 | 21.77 | 16.22 | 10.62 | 9.56 |
| `random_forest` | `stage_2_curated_domain` | 14 | **16.91** | 22.79 | 0.834 | 0.613 | 21.20 | 16.94 | 10.78 | 5.03 |
| `xgboost` | `stage_2_curated_domain` | 14 | **16.00** | 21.69 | 0.850 | 0.649 | 20.30 | 15.48 | 9.67 | 5.23 |

## Staged Feature Ablation Summary (Best Tuned MAE per Stage & Family)

| Stage | Feats | Linear | KNN | Random Forest | XGBoost |
|---|---:|---:|---:|---:|---:|
| `stage_1_match_state` | 7 | 16.93 | 17.24 | 16.97 | 16.44 |
| `stage_2_curated_domain` | 14 | 16.79 | 17.22 | 16.91 | 16.00 |
| `stage_3_plus_batters_and_settled` | 60 | 18.07 | 25.39 | 17.68 | 17.76 |
| `stage_4_plus_partnership_team_opp` | 74 | 18.66 | 23.19 | 17.57 | 17.56 |
| `stage_5_plus_enhanced_venue` | 81 | 18.83 | 22.18 | 17.53 | 17.63 |
| `stage_6_plus_interactions` | 87 | 19.01 | 21.44 | 17.52 | 17.69 |

## Selected Pipeline (Frozen Prior to 2026 Testing)

- **Model family:** `xgboost`
- **Feature stage:** `stage_2_curated_domain` (`14` features)
- **Hyperparameters:** `{"architecture": "hybrid_ridge_xgb", "ridge_alpha": 20.0, "n_estimators": 150, "max_depth": 3, "learning_rate": 0.03, "subsample": 0.8, "colsample_bytree": 0.8, "min_child_weight": 15, "reg_lambda": 10.0}`
- **2-Fold Mean MAE:** `16.00` runs (`RMSE=21.69`, `R²_rem=0.850`, `R²_total=0.649`)

## Chart

- `results/models/validation_comparison.png`
