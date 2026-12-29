# CricForecast Phase 3 Feature Engineering (`docs/features.md`)

This document defines the 90 engineered features (59 base + 31 enhanced domain/interaction features), historical time windows, fallback rules, and rebuild commands for `model_dataset.csv`, `development.csv`, and `test_2026.csv`.

## Rebuild Command

Run from the repository root after Phase 2 outputs exist (or run both phases sequentially):

```bash
python -m src.data.pipeline
python -m src.features.build_dataset
```

Outputs under `data/processed/` (gitignored):
- `model_dataset.csv`: `5,411` rows (`59` features + `6` identifiers + `remaining_runs` target)
- `development.csv`: `4,067` rows (`2023`–`2025`)
- `test_2026.csv`: `1,344` rows (`2026` held-out test set)

## Shared Feature Function & Leakage Guard

Both offline dataset generation (`src/features/build_dataset.py`) and live API inference call the single shared function `build_snapshot_features(snapshot, store, cutoff_date=...)` in `src/features/feature_builder.py`.

- **Historical cutoff:** Every historical lookup strictly filters `match_date < cutoff_date` using `bisect_left` on chronologically sorted records in `src/features/historical_store.py`.
- **Target exclusion:** `final_score` and `remaining_runs` are excluded from `FEATURE_COLUMNS`.

## Feature Groups & Formulas

### 1. Match State (10 features)
- `overs_completed`, `current_score`, `wickets_lost`, `last_5_runs`, `last_5_wickets`
- `wickets_in_hand = 10 - wickets_lost`
- `balls_left = 6 * (20 - overs_completed)`
- `current_run_rate = current_score / overs_completed`
- `run_rate_projection = current_score * 20 / overs_completed`
- `recent_run_rate = last_5_runs / min(overs_completed, 5)`

### 2. Live Batter Pair & Symmetry (8 features)
The `(batter_a, runs_a, balls_a)` and `(batter_b, runs_b, balls_b)` pair is sorted canonically (known batters alphabetically, `"Unknown"` second) so swapping inputs produces identical features:
- `runs_a`, `balls_a`, `live_sr_a`, `runs_b`, `balls_b`, `live_sr_b`, `pair_runs`, `pair_balls`
- Live strike rate uses `100 * runs / balls` when `balls > 0`, falling back to the batter's `prior_sr` when `balls == 0`.

### 3. Prior Batter Career & Phase Performance (10 features, Task 3.1)
For each batter (`_a` and `_b`) across all non-super-over IPL innings with `match_date < cutoff_date`:
- `prior_avg = prior_runs / prior_dismissals` (fallback: `prior_runs` if `0` dismissals with innings > 0, else `25.0`)
- `prior_sr = 100 * prior_runs / prior_balls` (wides excluded from `balls`; fallback: `130.0`)
- `phase_sr`: Strike rate in the upcoming over's phase (`powerplay`: overs 1–6, `middle`: overs 7–15, `death`: overs 16–20) when `phase_balls >= 12`; otherwise falls back to `prior_sr` (or league phase prior `128.0` / `126.0` / `152.0` if no history).
- `prior_innings`, `prior_balls`

### 4. Batter Recent Form — Last 5 & 10 Appearances (16 features, Task 3.2)
For each batter (`_a` and `_b`), using the most recent `5` and `10` prior IPL appearances (`match_date < cutoff_date`):
- `form5_runs`, `form5_sr`, `form5_innings`, `form5_balls`
- `form10_runs`, `form10_sr`, `form10_innings`, `form10_balls`
- If `form*_balls == 0`, strike rate falls back to `prior_sr` (or `130.0` if no prior history).

### 5. Symmetric Pair Aggregates (5 features)
- `pair_mean_prior_avg`, `pair_mean_prior_sr`, `pair_mean_phase_sr`, `pair_mean_form5_sr`, `pair_mean_form10_sr`

### 6. Batting Team & Opposition Bowling in Remaining Overs (7 features, Task 3.3)
Evaluated over earlier eligible 20-over first innings still active at `overs_completed` (`active_after_over[overs_completed - 1] == True`), prioritising:
1. Current season (`>= 3` active matches)
2. Current + previous season (`>= 3` active matches)
3. All prior seasons (`match_date < cutoff_date`)
4. League prior (`match_date < cutoff_date`, or static defaults if empty)

Features:
- `team_rem_runs_avg`, `team_rem_wickets_avg`, `team_rem_sample_count`
- `opp_rem_runs_conceded_avg`, `opp_rem_wickets_avg`, `opp_rem_sample_count`
- `opp_rem_economy = 6 * bowler_attributable_runs / legal_balls` (excluding byes and legbyes; fallback `8.50`)

### 7. Venue Lookups (3 features, Task 3.4)
- `venue_match_count`: Prior eligible first innings at `venue` before `cutoff_date`
- `venue_first_innings_avg`: Mean final score at `venue` (fallback: league mean first-innings score, or `175.0`)
- `venue_rem_runs_avg`: Mean runs added after `overs_completed` at `venue` (using the same season-priority and league fallback rules)


### 8. Settled Batter Performance (14 features)
Derived automatically from ball-by-ball `BatterInningsRecord` (`match_date < cutoff_date`) and live `(runs_a/b, balls_a/b)` without additional user inputs:
- `batter_*_is_settled`: `1` if `balls >= 10` or `runs >= 15`, else `0`; `pair_settled_count = is_settled_a + is_settled_b`
- `batter_*_cond_sr`: historical comparable strike rate (settled/death-settled SR when set; early + phase SR when newly arrived)
- `batter_*_accel_delta`: `settled_sr - early_sr` (`balls > 10` vs. `balls <= 10`)
- `batter_*_dismissal_prob`: comparable-state historical dismissal probability (`settled_dismissed / settled_reached` vs. `early_dismissed / innings`)
- `batter_*_finishing_sr`: settled death-over strike rate (fallback: overall death SR → prior SR)
- Symmetric pair means: `pair_mean_accel_delta`, `pair_mean_dismissal_prob`, `pair_mean_finishing_sr`

### 9. Partnership Performance & Batting Recovery (7 features)
- `partnership_sr`, `partnership_avg_contrib`, `partnership_sample_balls`, `partnership_has_sufficient`: pair history (`>= 18` balls & `>= 2` stands) with automatic team-level fallback
- `team_post_wicket_rr`, `team_cond_rem_rr`, `team_recovery_ratio`: historical scoring rate immediately after wickets fall and remaining run rate under comparable wickets lost

### 10. Enhanced Venue Intelligence (4 features)
- `venue_cond_rem_runs`, `venue_cond_rem_rr`: remaining runs at `venue` filtered to comparable wicket states (`abs(cum_wickets - wickets_lost) <= 1`)
- `venue_rem_runs_std`: remaining-runs standard deviation at `venue` from `overs_completed`
- `venue_recent_trend_total`: mean first-innings total over last 5 venue matches minus overall venue average

### 11. Domain Feature Interactions (6 features)
- `inter_bat_vs_bowl`: batting pair SR vs. opposition remaining economy
- `inter_depth_x_wickets_rem`: `wickets_in_hand * team_rem_rr`
- `inter_finishing_x_balls_rem`: `(pair_mean_finishing_sr / 100) * overs_remaining`
- `inter_venue_x_opp_bowling`: `venue_cond_rem_runs * (opp_rem_econ / 8.50)`
- `inter_crr_x_hist_accel`: `current_run_rate * max(0.5, 1 + pair_mean_accel_delta / 100)`
- `inter_bat_pos_vs_opp_wickets`: expected survival/scoring strength vs. opposition wicket rate
