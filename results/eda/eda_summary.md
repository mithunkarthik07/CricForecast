# CricForecast Phase 3 EDA Summary (Task 3.7)

Exploratory analysis computed strictly on `development.csv` (seasons `2023`–`2025` only; `2026` excluded).

- **Rows:** 4,067
- **Matches:** 215
- **Seasons:** {'2023': 1385, '2024': 1327, '2025': 1355}

## Key Distributions

| Column | Mean | Std | Min | Median | Max |
|---|---:|---:|---:|---:|---:|
| `remaining_runs` | 99.21 | 55.17 | 0.00 | 97.00 | 280.00 |
| `overs_completed` | 9.97 | 5.46 | 1.00 | 10.00 | 19.00 |
| `current_score` | 89.31 | 54.14 | 0.00 | 85.00 | 273.00 |
| `wickets_lost` | 2.49 | 2.04 | 0.00 | 2.00 | 9.00 |
| `current_run_rate` | 8.78 | 2.25 | 0.00 | 8.75 | 20.83 |
| `last_5_runs` | 40.61 | 16.39 | 0.00 | 42.00 | 106.00 |
| `pair_runs` | 39.35 | 28.66 | 0.00 | 34.00 | 205.00 |
| `team_rem_runs_avg` | 98.13 | 49.95 | 6.00 | 98.12 | 225.20 |
| `opp_rem_runs_conceded_avg` | 97.69 | 50.11 | 6.33 | 97.33 | 224.33 |
| `venue_rem_runs_avg` | 97.56 | 49.73 | 6.33 | 97.57 | 233.00 |

## Top 12 Correlations with `remaining_runs` (All Overs)

| Feature | Pearson r |
|---|---:|
| `overs_completed` | -0.9018 |
| `balls_left` | +0.9018 |
| `venue_cond_rem_runs` | +0.8930 |
| `venue_rem_runs_avg` | +0.8892 |
| `opp_rem_runs_conceded_avg` | +0.8874 |
| `team_rem_runs_avg` | +0.8778 |
| `inter_finishing_x_balls_rem` | +0.8737 |
| `inter_venue_x_opp_bowling` | +0.8590 |
| `team_rem_wickets_avg` | +0.8534 |
| `opp_rem_wickets_avg` | +0.8204 |
| `current_score` | -0.7987 |
| `wickets_lost` | -0.7633 |

## Top 12 Correlations with `remaining_runs` at Over 15

| Feature | Pearson r (Over 15) |
|---|---:|
| `wickets_lost` | -0.4831 |
| `wickets_in_hand` | +0.4831 |
| `inter_depth_x_wickets_rem` | +0.4517 |
| `inter_crr_x_hist_accel` | +0.4153 |
| `last_5_wickets` | -0.3836 |
| `current_score` | +0.3822 |
| `current_run_rate` | +0.3822 |
| `run_rate_projection` | +0.3822 |
| `last_5_runs` | +0.3489 |
| `recent_run_rate` | +0.3489 |
| `batter_b_form10_runs` | +0.3343 |
| `batter_b_form5_runs` | +0.3191 |

## Generated Charts

- `results/eda/target_and_state_distributions.png`
- `results/eda/top_feature_correlations.png`
