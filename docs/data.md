# CricForecast Data Inputs (Task 1.1)

This document records the verified raw data archives supplied for CricForecast and their paths in the repository. Both archives and `scripts/filter_dataset.py` are kept unmodified.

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

## Verification Command

```bash
python -c "import zipfile; [print(p, zipfile.ZipFile(p).testzip()) for p in ('data/raw/ipl_json.zip', 'data/raw/ipl_2023_2026.zip')]"
```

## Attribution

Match data is sourced from [Cricsheet](https://cricsheet.org/downloads/) under the [Open Data Commons Attribution License 1.0 (ODC-By)](https://opendatacommons.org/licenses/by/1-0/).
