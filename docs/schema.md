# CricForecast Phase 2 Data Schema & Exclusions

This document describes the Phase 2 data pipeline (`src/data/`), input archive checksums and date ranges, normalisation rules, eligibility criteria, exclusion counts, and generated CSV schemas under `data/processed/`.

## Rebuild Command

```bash
python -m src.data.pipeline
```

Generated files under `data/processed/` are gitignored and rebuilt from the unmodified raw archives in `data/raw/`.

## Input Archive Manifest

| Archive | SHA-256 | Matches | Date Range | Deliveries |
|---|---|---:|---|---:|
| `data/raw/ipl_json.zip` | `46FF2F5E41147510A55502E52EA8761B216A319974CAD907D6FF2D8C2D4BE495` | 1,243 | `2008-04-18` – `2026-05-31` | 295,732 |
| `data/raw/ipl_2023_2026.zip` | `529542E9E7373AC2AB6652CBA33A54D0ADC8B8C13B8D83B1A200760FF293976C` | 293 | `2023-03-31` – `2026-05-31` | 69,778 |

## Normalisation Rules (`src/data/normalise.py`)

- **Teams:** `Delhi Daredevils` → `Delhi Capitals`, `Kings XI Punjab` → `Punjab Kings`, `Royal Challengers Bangalore` → `Royal Challengers Bengaluru`, `Rising Pune Supergiants` → `Rising Pune Supergiant`.
- **Venues:** Historical stadium aliases (e.g., `Feroz Shah Kotla, Delhi` → `Arun Jaitley Stadium`, `M Chinnaswamy Stadium, Bangalore` / `Bengaluru` → `M. Chinnaswamy Stadium`, `Sardar Patel Stadium, Motera, Ahmedabad` → `Narendra Modi Stadium, Ahmedabad`, `Subrata Roy Sahara Stadium, Pune` → `Maharashtra Cricket Association Stadium, Pune`, `Punjab Cricket Association Stadium, Mohali, Chandigarh` → `Punjab Cricket Association IS Bindra Stadium, Mohali, Chandigarh`).
- **Players:** Whitespace-normalised display names; registry IDs preserved in delivery tables (`batter_id`, `non_striker_id`, `bowler_id`, `player_out_id`). Unknown incoming batter slots at over end are marked `"Unknown"`.

## First-Innings Eligibility & Exclusions

Only standard 20-over regulation first innings (`innings_number == 1`, `is_super_over == 0`, `allocated_overs == 20`) that either complete 20 overs (6+ legal balls in the 20th over) or end in a legitimate all-out (`10` wickets) are retained.

| Season | Raw Matches | Eligible Matches | Excluded (`incomplete_first_innings`) | Over Snapshots |
|---|---:|---:|---:|---:|
| 2023 | 74 | 73 | 1 | 1,384 |
| 2024 | 71 | 70 | 1 | 1,326 |
| 2025 | 74 | 72 | 2 | 1,357 |
| 2026 (held-out) | 74 | 71 | 3 | 1,344 |
| **Total** | **293** | **286** | **7** | **5,411** |

- **Development-only view (`data/processed/over_snapshots_dev.csv`):** 4,067 rows (seasons `2023`–`2025` only; `2026` excluded from exploratory analysis).
- **Unusual overs flagged:** 0 (excluding final innings-ending all-out overs).

## Delivery Tables (`all_deliveries.csv`, `modern_ipl_deliveries.csv`)

| Column | Type | Description |
|---|---|---|
| `match_id` | `string` | Cricsheet match identifier (JSON filename stem) |
| `match_date` | `string` | Match start date (`YYYY-MM-DD`) |
| `season` | `string` | IPL season label |
| `venue`, `venue_raw` | `string` | Canonical and raw stadium names |
| `allocated_overs` | `integer` | Scheduled innings overs (default `20`) |
| `innings_number` | `integer` | 1-indexed innings number |
| `is_super_over` | `integer` | `1` if super over, else `0` |
| `batting_team`, `batting_team_raw` | `string` | Canonical and raw batting franchise names |
| `bowling_team`, `bowling_team_raw` | `string` | Canonical and raw bowling franchise names |
| `over_number` | `integer` | 0-indexed over number (`0..19`) |
| `ball_in_over` | `integer` | 1-indexed delivery order within the over |
| `legal_ball_in_over` | `integer` | 1-indexed legal ball count within the over (`0` for wides/no-balls) |
| `batter`, `batter_id` | `string` | Striker name and Cricsheet registry ID |
| `non_striker`, `non_striker_id` | `string` | Non-striker name and Cricsheet registry ID |
| `bowler`, `bowler_id` | `string` | Bowler name and Cricsheet registry ID |
| `runs_batter`, `runs_extras`, `runs_total` | `integer` | Runs off bat, extras, and total delivery runs |
| `wides`, `noballs`, `byes`, `legbyes`, `penalty_runs` | `integer` | Delivery extra breakdowns |
| `innings_penalty_runs` | `integer` | Innings-level `pre` + `post` penalty runs |
| `is_legal_ball` | `integer` | `1` if neither wide nor no-ball, else `0` |
| `is_wicket` | `integer` | `1` for legitimate dismissal (`retired hurt` excluded = `0`) |
| `wicket_kind` | `string` | Raw dismissal/retirement kind if present |
| `player_out`, `player_out_id` | `string` | Out/retired player name and registry ID |

## Over Snapshots (`over_snapshots.csv`, `over_snapshots_dev.csv`)

Unique row key: `(match_id, overs_completed)`. Snapshots are emitted after completed overs `1..19` only while play can continue (`wickets_lost < 10`).

| Column | Type | Description |
|---|---|---|
| `match_id` | `string` | Match identifier |
| `match_date` | `string` | Match date (`YYYY-MM-DD`) |
| `season` | `string` | Season (`2023`–`2026`; `2023`–`2025` in `_dev.csv`) |
| `batting_team`, `bowling_team`, `venue` | `string` | Canonical fixture identifiers |
| `overs_completed` | `integer` | Completed overs (`1..19`) |
| `current_score` | `integer` | Cumulative runs at over end |
| `wickets_lost` | `integer` | Cumulative legitimate dismissals (`0..9`) |
| `batter_a`, `runs_a`, `balls_a` | `string, int, int` | First active batter (sorted canonically; `"Unknown", 0, 0` if vacated on final ball) |
| `batter_b`, `runs_b`, `balls_b` | `string, int, int` | Second active batter (sorted canonically; `"Unknown", 0, 0` if vacated on final ball) |
| `last_5_runs` | `integer` | Runs in the last 5 completed overs (or all completed overs if `< 5`) |
| `last_5_wickets` | `integer` | Wickets in the last 5 completed overs (or all completed overs if `< 5`) |
| `final_score` | `integer` | Final first-innings total (target reference; excluded from model inputs) |
| `remaining_runs` | `integer` | Training target: `final_score - current_score` |
