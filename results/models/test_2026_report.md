# CricForecast Held-Out 2026 Evaluation Report (Tasks 4.9–4.10)

Single held-out evaluation of the locked `2023–2025` pipeline on `test_2026.csv`.
Hyperparameters and selected features were frozen before touching 2026.

- **Locked pipeline:** `xgboost` (`stage_1_match_state`, `7` features, seed `42`)
- **Train (`2023–2025`):** `215` matches / `4,067` rows
- **Test (`2026`):** `71` matches / `1,344` rows

## Overall Test Comparison

| Model | MAE (Runs) | RMSE (Runs) | R² (Remaining) | R² (Final Score) | O6 MAE | O10 MAE | O15 MAE | O19 MAE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `run_rate_baseline` | 27.42 | 40.13 | 0.517 | -0.241 | 35.07 | 24.00 | 13.30 | 5.28 |
| **`xgboost` (locked 2023–2025)** | **18.45** | **24.23** | 0.824 | 0.548 | 22.48 | 18.78 | 12.15 | 5.40 |

- **Overall MAE improvement vs. run-rate baseline:** `+8.97` runs
- **Mean bias (pred − actual):** `-0.42` runs
- **Median |error|:** `13.98` runs (`p90=41.59`)
- **Within 10 runs:** `37.7%` | **Within 20 runs:** `63.8%`

## Error Breakdown by Phase

| Phase | Rows | Locked ML MAE | Baseline MAE |
|---|---:|---:|---:|
| `powerplay_1_6` | 426 | 26.15 | 47.68 |
| `middle_7_15` | 639 | 17.60 | 22.02 |
| `death_16_19` | 279 | 8.65 | 8.85 |

## Chart & Predictions

- `results/models/test_2026_evaluation.png`
- `results/models/test_2026_predictions.csv`
- `results/models/production_manifest.json` *(2023–2026 refit for deployment; held-out scores above belong strictly to the locked 2023–2025 model)*
