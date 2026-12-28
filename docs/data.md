# CricForecast Data Source & Input Specification (Tasks 1.1 & 1.3)

This document records the verified raw data archives, the Cricsheet data source details, and the 14 shared prediction input fields agreed upon for dataset generation, model training, FastAPI, and the React frontend. Both raw archives and `scripts/filter_dataset.py` are kept unmodified.

## Data Source

- **Provider:** [Cricsheet](https://cricsheet.org/) (ball-by-ball IPL match records)
- **Download:** `https://cricsheet.org/downloads/ipl_json.zip`
- **Format:** Cricsheet JSON format v1.3.0 (`https://cricsheet.org/format/json/`)
- **Licence:** [Open Data Commons Attribution License 1.0 (ODC-By)](https://opendatacommons.org/licenses/by/1-0/) — `LICENSE.txt` is preserved inside both archives.
- **Project Scope:** Standard 20-over first innings only. Super overs, reduced first-innings allocations, and incomplete first innings are excluded during Phase 2 processing (legitimate early all-outs are retained).

## Verified Input Archives

Both archives were verified as readable using Python's `zipfile` standard library module (`zipfile.ZipFile.testzip()` returned `None` with all JSON entries decoding cleanly).

| Archive Path | Purpose | Total ZIP Entries | Match JSON Files | Metadata Files | Season Coverage |
|---|---|---:|---:|---|---|
| `data/raw/ipl_json.zip` | Historical lookups (full Cricsheet IPL archive) | 1,245 | 1,243 | `LICENSE.txt`, `README.txt` | 2007/08 – 2026 |
| `data/raw/ipl_2023_2026.zip` | Prediction & evaluation rows (filtered subset) | 295 | 293 | `LICENSE.txt`, `README.txt` | 2023 – 2026 |

### Filtered Archive Season Breakdown (`data/raw/ipl_2023_2026.zip`)

| Season | Match JSON Count |
|---|---:|
| 2023 | 74 |
| 2024 | 71 |
| 2025 | 74 |
| 2026 | 74 |
| **Total** | **293** |

## Usage & Integrity Rules

- **Do not modify raw inputs:** `data/raw/ipl_json.zip`, `data/raw/ipl_2023_2026.zip`, and `scripts/filter_dataset.py` must remain unchanged.
- **Avoid duplicate rows:** Use `data/raw/ipl_2023_2026.zip` for prediction rows and `data/raw/ipl_json.zip` for historical lookups. Never concatenate the two delivery tables, as 2023–2026 matches appear in both archives.

## Shared Prediction Input Fields (14 Inputs)

The offline feature pipeline, FastAPI `/predict` endpoint, and React prediction form share the exact 14 field names below.

| # | Group | Field Name | Type & Constraints | Example |
|---:|---|---|---|---|
| 1 | Fixture | `batting_team` | `string` (canonical team name, `!= bowling_team`) | `RCB` |
| 2 | Fixture | `bowling_team` | `string` (canonical team name, `!= batting_team`) | `CSK` |
| 3 | Fixture | `venue` | `string` (canonical stadium name) | `M. Chinnaswamy Stadium` |
| 4 | State | `overs_completed` | `integer` (`1..19`) | `15` |
| 5 | State | `current_score` | `integer` (`>= 0`) | `150` |
| 6 | State | `wickets_lost` | `integer` (`0..9`) | `3` |
| 7 | Batter A | `batter_a` | `string` (player name or explicit unknown) | `Virat Kohli` |
| 8 | Batter A | `runs_a` | `integer` (`>= 0`) | `78` |
| 9 | Batter A | `balls_a` | `integer` (`>= 0`) | `45` |
| 10 | Batter B | `batter_b` | `string` (player name or explicit unknown; distinct if both known) | `Tim David` |
| 11 | Batter B | `runs_b` | `integer` (`>= 0`) | `24` |
| 12 | Batter B | `balls_b` | `integer` (`>= 0`) | `12` |
| 13 | Recent Form | `last_5_runs` | `integer` (`>= 0`, `<= current_score`; last 5 completed overs or all completed overs if `< 5`) | `52` |
| 14 | Recent Form | `last_5_wickets` | `integer` (`>= 0`, `<= wickets_lost`; last 5 completed overs or all completed overs if `< 5`) | `1` |

### Notes & Offline Columns

- **Batter symmetry:** Canonicalise the `(batter_a, batter_b)` pair consistently or use symmetric features so swapping the two batter inputs does not alter predictions.
- **Offline identifiers:** Keep `match_id`, `match_date`, and `season` for joins and chronological splits, with `(match_id, overs_completed)` as the unique row key.
- **Training target:** `remaining_runs = final_score - current_score`. Exclude both `remaining_runs` and `final_score` from model inputs.

## Verification Command

```bash
python -c "import zipfile; [print(p, zipfile.ZipFile(p).testzip()) for p in ('data/raw/ipl_json.zip', 'data/raw/ipl_2023_2026.zip')]"
```

## Attribution

Match data is sourced from [Cricsheet](https://cricsheet.org/downloads/) under the [Open Data Commons Attribution License 1.0 (ODC-By)](https://opendatacommons.org/licenses/by/1-0/).
