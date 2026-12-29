# CricForecast Held-Out 2026 Evaluation Report (Tasks 4.9–4.10)

Single held-out evaluation of the locked `2023–2025` pipeline on `test_2026.csv`.
Hyperparameters and selected features were frozen before touching 2026.

- **Locked pipeline:** `xgboost` (`stage_2_curated_domain`, `14` features, seed `42`)
- **Train (`2023–2025`):** `215` matches / `4,067` rows
- **Test (`2026`):** `71` matches / `1,344` rows

## Overall Test Comparison

| Model | MAE (Runs) | RMSE (Runs) | R² (Remaining) | R² (Final Score) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `run_rate_baseline` | 27.42 | 40.13 | 0.517 | -0.241 | 35.07 | 24.00 | 13.30 | 5.28 |
| **`xgboost` (locked 2023–2025)** | **18.15** | **24.27** | 0.823 | 0.546 | 24.19 | 18.30 | 12.06 | 5.00 |

- **Overall MAE improvement vs. run-rate baseline:** `+9.27` runs
- **Mean bias (pred − actual):** `-0.53` runs
- **Median |error|:** `13.42` runs (`p90=41.19`)
- **Within 10 runs:** `40.0%` | **Within 20 runs:** `64.7%`

## Error Breakdown by Phase

| Phase | Rows | Locked ML MAE | Baseline MAE |
|---|---:|---:|---:|
| `powerplay_1_6` | 426 | 25.60 | 47.68 |
| `middle_7_15` | 639 | 17.47 | 22.02 |
| `death_16_19` | 279 | 8.35 | 8.85 |

## Chart & Predictions

- `results/models/test_2026_evaluation.png`
- `results/models/test_2026_predictions.csv`
- `results/models/production_manifest.json` *(2023–2026 refit for deployment; held-out scores above belong strictly to the locked 2023–2025 model)*
