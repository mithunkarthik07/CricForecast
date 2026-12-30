# CricForecast

A context-aware IPL first-innings score prediction system using machine learning, historical player performance, bowling strength, venue characteristics and real-time match dynamics.

See [WORKFLOW.md](WORKFLOW.md) for the development plan, task assignments, file ownership and merge policy.

## Local Setup

Requires **Python 3.11**.

```bash
# 1. Clone the repository
git clone https://github.com/mithunkarthik07/CricForecast.git
cd CricForecast

# 2. Create and activate a virtual environment
python -m venv .venv
# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

# 3. Install pinned Python dependencies
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

# 4. Run the FastAPI backend (http://127.0.0.1:8000)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# 5. Run the React + Vite frontend (http://localhost:5173)
cd frontend
npm ci
VITE_API_BASE_URL=http://127.0.0.1:8000 npm run dev
```

## Raw Dataset Files (Tracked)

Both Cricsheet source archives and the filtering script remain tracked in Git:

- `data/raw/ipl_json.zip` — Original untouched Cricsheet IPL archive (1,243 matches, 2008–2026)
- `data/raw/ipl_2023_2026.zip` — Filtered archive for prediction rows (293 matches, 2023–2026)
- `scripts/filter_dataset.py` — Reproducible script used to generate `data/raw/ipl_2023_2026.zip`

Generated datasets (`data/processed/`), model binaries, secrets and local caches are excluded via `.gitignore`.

## Local Checks

Run from the repository root:

```bash
# Quality (strict static checks + bytecode compilation)
python -m ruff check --select E,F,W,B,PIE,C4 --ignore E501 .
python -m compileall -q src ci scripts tests

# Data integrity
python ci/check_archive.py

# Tests
python -m pytest -v --tb=short --strict-markers

# Frontend tests & production build
cd frontend && npm test && npm run build

# Merge gate (raw ZIP SHA-256, exact counts, tracked-file policy)
python ci/check_merge_gate.py
```

## Data Attribution

CricForecast uses IPL match data from [Cricsheet](https://cricsheet.org/downloads/) under the [Open Data Commons Attribution License 1.0 (ODC-By)](https://opendatacommons.org/licenses/by/1-0/). Original project code in this repository is licensed under the MIT License (`LICENSE`).
