# CricForecast Phase 3 Availability & Sparse-History Audit (Task 3.8)

Audit performed strictly on `development.csv` (`2023`–`2025`, `2026` excluded).

- **Rows audited:** 4,067
- **Features audited:** 90
- **Columns with NaN/missing values:** 0
- **Columns with non-finite values:** 0

## Unknown Players & Sparse Histories

| Condition | Row Count | Share (%) |
|---|---:|---:|
| `batter_a_no_prior_innings` | 64 | 1.57% |
| `batter_b_no_prior_innings` | 249 | 6.12% |
| `batter_a_sparse_lt5_innings` | 298 | 7.33% |
| `batter_b_sparse_lt5_innings` | 403 | 9.91% |
| `batter_a_zero_form5_balls` | 64 | 1.57% |
| `batter_b_zero_form5_balls` | 249 | 6.12% |
| `batter_a_zero_balls_live` | 36 | 0.89% |
| `batter_b_zero_balls_live` | 230 | 5.66% |
| `team_rem_sparse_lt3_matches` | 0 | 0.00% |
| `opp_rem_sparse_lt3_matches` | 0 | 0.00% |
| `venue_sparse_lt3_matches` | 171 | 4.20% |
| `venue_zero_prior_matches` | 57 | 1.40% |

## Snapshot `'Unknown'` Batter Slots

- `batter_a_unknown_rows`: 0
- `batter_b_unknown_rows`: 187
- `any_batter_unknown_rows`: 187

## Manual-Entry Availability Classification

- **Directly derived from the 12 manual inputs:** 16 features
- **Live state with historical prior fallback (`balls == 0`):** 2 features (`live_sr_a, live_sr_b`)
- **Supplied automatically via backend historical lookups:** 72 features
- **All 90 model features are available at prediction time** using the 12 manual inputs + backend `HistoricalStore` lookups.

### Inputs Flagged as Unavailable During Manual Entry

- **`final_score`:** Future match target; unavailable at prediction time.
- **`remaining_runs`:** Training label (final_score - current_score); unavailable at prediction time.
- **`match_id`:** Offline historical dataset key; not entered manually by users.
- **`individual_bowler_id_and_quotas`:** Not in the 14 shared manual inputs; replaced by team-level opposition bowling features.
- **`future_deliveries_and_dismissals`:** Post-over events; strictly excluded to prevent leakage.
