# CricForecast · Development workflow

**Goal** — Predict the final IPL first-innings total after each completed over while the innings is still in progress. Compare the forecast with the current run-rate projection. Build and test the model before starting the website.

**Scope** — Standard 20-over first innings, manual match entry, and a two-person team. Chase prediction, winner prediction, live feeds and research papers are outside this release.

**Member 1 · Vignesh** owns data engineering, React implementation and frontend deployment.

**Member 2 · Mithun** owns machine learning, UI/UX design, FastAPI and backend deployment.

Use the task numbers in GitHub issues and pull requests. Work in parallel within each phase and confirm the completion criteria together. The three CI checks apply to every pull request targeting `main`.

## Before Phase 1 · Mithun’s separate Antigravity task

Mithun handles the season split once, outside the six team phases. Check that the following files are present on `main` before starting the shared tasks.

| File | Expected contents |
|---|---|
| `data/raw/ipl_json.zip` | Untouched Cricsheet archive, 1,243 match files from 2008–2026 |
| `data/raw/ipl_2023_2026.zip` | 293 unchanged match JSON files with both innings where available, metadata, licence and updated README |
| `scripts/filter_dataset.py` | Reproducible script for creating the filtered ZIP |

**Handoff** — Mithun verifies 74, 71, 74 and 74 match files for 2023, 2024, 2025 and 2026 respectively. Vignesh reads the supplied ZIPs directly. If the filtered archive is missing or incorrect, report the discrepancy to Mithun before proceeding. Do not repeat the split in Phase 2.

**Avoid duplicates** — Use the filtered ZIP for prediction rows and the full ZIP for historical lookups. The same recent matches occur in both files. Never concatenate the two delivery tables. The later training and test split still applies.

## Phase overview

| Phase | Vignesh | Mithun | Joint deliverable |
|---|---|---|---|
| 1 | Archive validation | Baseline, tests and CI | Three required checks |
| 2 | Delivery tables and over snapshots | Splits and metrics | Verified 2023–2026 dataset |
| 3 | Historical features and formulas | EDA and feature comparisons | Model-ready rows |
| 4 | Leakage and prediction checks | Tune, evaluate and retrain | Test report and deployment model |
| 5 | React implementation | UI/UX design and FastAPI | Working website |
| 6 | GitHub Pages | Render and model serving | Verified public release |

**First session after the handoff** — Vignesh starts 1.1–1.2 while Mithun starts 1.4–1.5. Agree on 1.3 together. Finish the initial CI setup before merging unrelated work.

## Parallel work and independent pushes

**One code task → one branch → one pull request to `main`.** Vignesh and Mithun can commit and push at the same time. Task numbers identify work, not a required sequence. Only a real dependency should delay a merge. The joint checkpoint happens after the phase’s tasks are merged.

### Repeat for each phase

1. Agree on the inputs and outputs in one GitHub issue. Copy the phase checklist there. Update task progress in the issue instead of both editing this document.
2. Pick any ready task in your own list. Start a fresh branch from the latest `main` and use a separate checkout or Codex worktree for each active task.
3. Edit only your assigned files. Commit and push whenever ready, even if the other member is still working. Use a draft pull request for partial work. Record tasks that change no files in the issue.
4. Open a pull request directly into `main` for each code task. Include the task number, tests and dependencies. Each pull request gets its own three checks. Merge a ready task when its checks pass. Either member can merge first.
5. If another task supplies a required file or API, push your branch now and keep its pull request in draft. Use fixtures while waiting. After the dependency merges, bring the latest `main` into your branch, test the real integration and push again. If the other member changes shared code, refresh and rerun checks before merging.
6. When all tasks are complete, both pull the latest `main`, run the joint check below and confirm the result in the issue. Fix any integration problems in separate pull requests. Begin the next phase only after both confirm.

**One-time CI setup** — Until the workflow exists, GitHub cannot run the three checks on other branches. Push tasks 1.2, 1.5 and 1.6 independently. Mithun brings the archive checker and baseline test commits into the 1.6 branch before opening the first CI pull request. Merge this setup pull request only after all three jobs pass and the ruleset is active. Mark the included commits as delivered in the issue and close any duplicate pull requests. Refresh other open branches from `main` to trigger CI. No shared phase branch is needed.

### File ownership and joint checks

| Phase | Vignesh edits | Mithun edits | Check together |
|---|---|---|---|
| 1 · Setup | `ci/check_archive.py`, `docs/data.md` | `.github/workflows/ci.yml`, `requirements.txt`, `src/baseline.py`, `tests/test_baseline.py` | All three checks run on each task pull request after setup |
| 2 · Match records | `src/data/`, `tests/data/`, `docs/schema.md` | `src/models/metrics.py`, `src/models/splits.py`, `tests/models/` | Reconcile one match at overs 6, 10 and 15 |
| 3 · Features | `src/features/`, `tests/features/`, `docs/features.md` | `src/analysis/`, `tests/analysis/`, `results/eda/` | Check feature availability and future-data leakage |
| 4 · Models | `tests/features/`, `docs/data-audit.md` | `src/models/`, `tests/models/`, `results/models/` | Review validation, freeze the pipeline, then evaluate 2026 once |
| 5 · Website | `frontend/`, including frontend tests and lockfile | `.github/workflows/ci.yml`, `docs/design/`, `docs/api.md`, `backend/`, `tests/api/` | Compare the dashboard and offline prediction for the same inputs |
| 6 · Release | `.github/workflows/pages.yml`, `frontend/`, `docs/frontend.md` | `.github/workflows/backend.yml`, `backend/`, `docs/deployment.md`, `README.md` | Verify the API and frontend preview before merging, then smoke-test production |

**Shared files** — Mithun maintains the root README, workflow document, Python dependencies, `.gitignore` and CI configuration. Vignesh maintains the dataset schema and frontend dependencies. Agree on an owner for any unlisted file before editing. Keep generated tables, trained models, caches and secrets out of commits.

**Phase 5 handoff** — Mithun shares a wireframe and example API request and response in the phase issue first. Vignesh uses mock responses to build React components while Mithun develops the backend. Switch to the real endpoint for the joint review.

**If Git reports a conflict**, pause the merge. Review the overlapping lines together, have the file owner reconcile both edits and rerun tests. Avoid force pushes and wholesale replacement of either person’s changes.

### Example simultaneous pushes in Phase 2

Vignesh runs these commands in his own checkout for task 2.1.

```bash
git fetch origin
git switch -c vignesh/2.1-delivery-parser origin/main
# Implement and test task 2.1
git add src/data/delivery_parser.py
git commit -m "2.1 Parse deliveries and record archive coverage"
git push -u origin HEAD
```

At the same time, Mithun runs these commands in his own checkout for task 2.8.

```bash
git fetch origin
git switch -c mithun/2.8-sample-match origin/main
# Implement and test task 2.8
git add tests/models/test_sample_match.py
git commit -m "2.8 Test the run-rate baseline on a sample match"
git push -u origin HEAD
```

Use the actual filenames you created. Both pull requests target `main`. If you need changes from a merged task, commit your own edits first, then run `git fetch origin`, `git merge origin/main` and `git push` on your task branch.

## Four checks before merging into main (and on push to main)

| GitHub check | What it catches | Local command |
|---|---|---|
| CricForecast Quality | Python syntax errors, undefined names, bugbear issues, comprehension/pie anti-patterns, and bytecode compile failures | `python -m ruff check --select E,F,W,B,PIE,C4 --ignore E501 .` & `python -m compileall -q src ci scripts tests` |
| CricForecast Data | Missing or unreadable ZIPs, missing licence, duplicate IDs, missing key match fields, missing project seasons, and sample archive parse smoke failure | `python ci/check_archive.py` |
| CricForecast Tests | Pinned `requirements.txt` installation, Python tests with `--strict-markers`, then a React production build once the frontend exists | `python -m pytest -v --tb=short --strict-markers` |
| CricForecast Merge Gate | Upstream job failures, raw ZIP SHA-256 drift, exact season count mismatches (`2023=74, 2024=71, 2025=74, 2026=74`), forbidden tracked files (`data/processed/`, binaries, secrets), and missing governance docs | `python ci/check_merge_gate.py` |

Run from the repository root after installing `python -m pip install -r requirements.txt`. From Phase 5 onward, also run `npm ci` and `npm run build` inside `frontend/` within the existing Tests job. Quality, Data, and Tests run in parallel, followed by `CricForecast Merge Gate`; all four also run automatically on merges/pushes into `main`. They do not enforce line wrapping, code coverage thresholds, model accuracy, or reviewer approval. No training or held-out model evaluation runs in CI.

**Merge policy** — Wait for all four checks to pass on the latest commit. If one fails, fix it on the same branch and push again. Merge each task manually once its dependencies are satisfied and all four checks pass. The phase review does not block independent task merges.

Private repositories need a GitHub plan that supports [branch rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository). Without enforcement, CI reports results but the team must follow the merge policy manually.

## Phase 1 · Repository setup and CI

### Vignesh

- [x] **1.1** Confirm both ZIPs from Mithun’s handoff are readable with Python’s `zipfile` module. Record their paths in `docs/data.md`. Leave the ZIPs and filtering script unchanged.
- [x] **1.2** Create `ci/check_archive.py` to check both ZIPs for readable JSON, licence files, required metadata and unique IDs within each archive. Confirm the filtered IDs match the full archive’s 2023–2026 IDs. Report missing or extra IDs and exit nonzero on failure. No training or test scoring in CI.
- [x] **1.3** Document the data source and agree on the 14 input fields with Mithun.

### Mithun

- [x] **1.4** Pin Python dependencies, document clean setup and configure `.gitignore` for generated data, model binaries, secrets and caches. Keep both input ZIPs and Mithun’s filtering script tracked.
- [x] **1.5** Create `src/baseline.py` and `tests/test_baseline.py`. Test 150/3 after 15 overs → 200, zero runs, invalid overs and finished innings.
- [x] **1.6** Create `.github/workflows/ci.yml` with exactly three independent jobs named as in the table. Run them on every pull request into `main` without path filters. Check out the repo, set up Python 3.11 and install the dependencies each job needs. Use the commands in the CI table above. A failed job must report failure.
- [x] **1.7** Once the three jobs appear on the first CI pull request, under **Settings → Rules → Rulesets**, create an active branch ruleset targeting `main`. Require a pull request and all three named GitHub Actions checks. Use zero required approvals and leave the bypass list empty.

**Phase complete when** both members can run the checks locally and see all three pass on the setup pull request. Verify on a temporary pull request that a deliberately incorrect expected value fails the tests and blocks merging. Restore the correct value and close the temporary pull request.

## Phase 2 · Data cleaning and over-by-over records

### Vignesh

- [x] **2.1** Record checksums, counts and date ranges for both inputs. Build a reusable delivery parser and generate `all_deliveries.csv` from `ipl_json.zip` for historical lookups. Preserve match IDs, dates, team names, player IDs, innings and delivery order.
- [x] **2.2** Read `ipl_2023_2026.zip` directly with the same parser to generate `modern_ipl_deliveries.csv`. Normalise player, franchise and venue identifiers consistently across both tables. Reconcile IDs with the filtered ZIP before applying eligibility rules.
- [x] **2.3** Use the first regulation innings. Exclude super overs, reduced first-innings allocations and incomplete first innings. Keep legitimate early all-outs. Record every exclusion with a reason and count by season.
- [x] **2.4** Sum delivery total runs including extras, reconcile any innings penalties, and count legitimate dismissals. Wides and no-balls do not consume legal balls. Retired hurt does not count as a wicket.
- [x] **2.5** Use the recorded over boundaries. Validate legal ball counts and flag unusual overs for review. Generate one row after each completed over from 1 through 19 only while play can continue. Skip completed innings.
- [x] **2.6** Verify the batting pair after wickets or retirements. If the incoming batter is unknown at prediction time, mark that slot unknown. Never read the next delivery to identify them.
- [x] **2.7** Export `over_snapshots.csv` for eligible 2023–2026 first innings. Document column types and exclusions by reason and season. Provide a development-only view for Mithun. Keep 2026 out of exploratory analysis.

### Mithun

- [x] **2.8** Build a small synthetic match using the agreed fields. Check that 150/3 after 15 overs projects to 200.
- [x] **2.9** Implement chronological splits by match ID and season. Reserve 2026 for final testing.
- [x] **2.10** Implement MAE, RMSE and R². Test the results against hand-calculated examples.
- [x] **2.11** Inspect development data for missing fields, duplicates and incorrect over counts.

**Phase complete when** both members verify scores and wickets against a scorecard at overs 6, 10 and 15. Vignesh hands Mithun the development data and field definitions.

## Phase 3 · Historical features and analysis

### Vignesh

- [x] **3.1** Calculate prior batting averages, strike rates and phase-specific performance for the two current batters.
- [x] **3.2** Calculate player form across the previous 5 and 10 IPL appearances. Track how many innings and balls contributed. Document formulas, time windows and fallback rules in `docs/features.md`.
- [x] **3.3** Calculate team scoring and opposition bowling statistics for the remaining overs.
- [x] **3.4** Build venue lookups with sample counts and fallbacks for sparse histories.
- [x] **3.5** Combine the lookups in a shared function and test that future deliveries and matches cannot change earlier features.
- [x] **3.6** Generate `model_dataset.csv` and split it by season into development and sealed test files. Verify unique keys, nonnegative remaining runs and exactly one feature row per eligible snapshot. Document a rebuild command.

### Mithun

- [x] **3.7** Plot feature distributions and correlations on development data.
- [x] **3.8** Check unknown players, sparse histories and missing values. Flag inputs unavailable during manual entry.
- [x] **3.9** Compare feature groups with a simple regression on validation folds. Record which features help at over 15 and across all overs. Keep these results separate from the final test.

**Phase complete when** the feature table has unique match-over keys and passes the leakage tests. Both members agree on which features the website can supply.

## Phase 4 · Model selection and testing

### Vignesh

- [x] **4.1** Reproduce selected features from raw matches and check the historical cutoffs.
- [x] **4.2** Verify that the training and prediction inputs share names, units, order and fallback behaviour.
- [x] **4.3** Independently reproduce the selected model’s prediction for a sample over.

### Mithun

- [x] **4.4** Inspect missing values, feature distributions and correlations on development data. Fit imputers, encoders, scalers and feature selection within each training fold. Scale KNN inputs.
- [x] **4.5** Compare current run rate × 20 with Multiple Linear Regression, KNN Regression, Random Forest and XGBoost. Predict remaining runs and add the current score. Clamp negative remaining runs to zero.
- [x] **4.6** Tune on the two chronological validation folds only. Compare odd K values and neighbour weighting for KNN, tree depth and leaf size for Random Forest, and depth, learning rate and tree count for XGBoost. Use ordinary linear regression as a fixed benchmark. Log the parameter grid and random seed.
- [x] **4.7** Start with match state alone. Add batter, team, venue and bowling features in stages. Compare on identical eligible rows. Log settings, random seeds, model versions and feature lists.
- [x] **4.8** Select the model with the lowest average validation MAE across both seasons. Report MAE in runs by over, especially overs 6, 10, 15 and 19. Also report RMSE, R², match counts and row counts. If results are close, prefer the simpler stable pipeline.
- [x] **4.9** Freeze features and settings before evaluating 2026. Historical statistics may update after each earlier match as they would during deployment. Keep fitted model parameters fixed throughout testing.
- [x] **4.10** Save the test predictions, baseline comparison and error breakdown. If performance disappoints, report it honestly. Further tuning on 2026 consumes that holdout.
- [x] **4.11** Preserve the locked 2023–2025 model and its 2026 report. Refit the selected pipeline on 2023–2026 for future matches. Package the production model with its preprocessing, feature order, historical lookup tables, cutoff date and dependency versions. Never attribute the held-out scores to the refit.

**Phase complete when** the team has saved the selected pipeline, baseline comparison and 2026 test report. Begin the website only after this review.

## Phase 5 · UI/UX, React and FastAPI

### Vignesh

- [ ] **5.1** Turn Mithun’s mockups into responsive components and connect the form and results to the FastAPI endpoints.
- [ ] **5.2** Build team and venue selectors, the two batter entries and match-state inputs. Show a clear unknown-player option.
- [ ] **5.3** Display predicted total, remaining runs, run-rate projection and the difference between the two totals.
- [ ] **5.4** Plot only predictions recorded during the current match. A single entry at over 15 supplies one point. Reset history when a new match starts.
- [ ] **5.5** Check loading, error and empty states, mobile layout and keyboard navigation. Show data attribution in the footer.
- [ ] **5.6** Implement Home, Predictor, Analytics, Model Performance and About pages. Include team, venue and player filters, validation charts, the locked test results, data attribution and the repository link.
- [ ] **5.7** Provide the frontend lockfile and a reproducible production build. Add a browser test covering match entry, prediction, next-over update and reset.

### Mithun

- [ ] **5.8** Map the steps from choosing a match to entering the 14 fields, viewing the prediction and updating the next over.
- [ ] **5.9** Share desktop and mobile mockups with Vignesh. Specify the layout, typography, colours and chart labels. Distinguish the ML prediction from the run-rate projection even without colour.
- [ ] **5.10** Define validation messages, loading states, missing-player behaviour and API errors. Walk through a sample prediction with Vignesh before implementation.
- [ ] **5.11** Implement `GET /health`, `GET /options` for teams, venues and players, and `POST /predict` for the 14 inputs.
- [ ] **5.12** Reject identical teams, duplicate known batters, invalid overs, finished innings, negative values and recent totals exceeding the innings totals. Return clear field-level errors.
- [ ] **5.13** Return `predicted_remaining_runs`, `predicted_final_score`, `run_rate_projection`, `model_version` and any fallback warnings. Return a clear service error if the model is missing.
- [ ] **5.14** Expose versioned aggregate statistics and evaluation reports through read-only endpoints. Label validation and held-out results clearly. Provide sample responses to Vignesh.
- [ ] **5.15** Extend the existing Tests job with the React build once the lockfile is available. Keep exactly three required checks. Test the complete form-to-API prediction against an offline example with Vignesh.
- [ ] **5.16** Review the working interface on desktop and mobile. Share any usability issues with Vignesh for fixes.

**Phase complete when** the website and offline pipeline produce the same forecast for identical inputs. Mithun reviews desktop and mobile usability with Vignesh.

## Phase 6 · Deployment and release

### Vignesh

- [ ] **6.1** Configure React assets and routing for `/CricForecast/` and the production API URL. Set up `.github/workflows/pages.yml` to build and publish the frontend automatically after changes merge into `main`. Check page refreshes on the preview.
- [ ] **6.2** Check mobile layout, keyboard navigation, error states and Cricsheet attribution.
- [ ] **6.3** Document frontend setup and the expected Pages URL in `docs/frontend.md`. Send the link to Mithun for the README.

### Mithun

- [ ] **6.4** Deploy FastAPI and the versioned production model to Render. Automate backend releases from merged `main`. Configure the frontend origin, keep secrets in deployment settings and verify the model loads before declaring the API ready.
- [ ] **6.5** Check the health endpoint and model version. Compare a deployed forecast with the offline result.
- [ ] **6.6** Update the README with the frontend link and model limitations. Keep the previous model for rollback. Tag the release after production smoke tests.

**Release checks** — Deployment workflows run after merge and do not add required pull request checks. Coordinate the first release so the API is ready before the public frontend goes live. If a production check fails, restore the last known working build and model.

**Ready for release when** both members reproduce setup from a clean checkout and test a valid prediction, unknown batter, invalid request and API outage on the preview.

**After deployment** Vignesh checks the published Pages URL and Mithun verifies the production API. Both compare a forecast with the offline result before tagging the release.

## Reference · Dataset coverage

The supplied Cricsheet archive contains **1,243 match files** across 2008–2026. Counts below are before eligibility checks.

| Match years | Files | Purpose |
|---|---:|---|
| 2008–2022 | 950 | Historical statistics where recent samples are sparse |
| 2023 | 74 | Initial training |
| 2024 | 71 | First validation season, then training |
| 2025 | 74 | Second validation season, then training |
| 2026 | 74 | Reserved final test, then deployment retraining |

### Generated data files

Vignesh generates these files under `data/processed/` with Python scripts. Keep both archives unchanged. Give Mithun the scripts, schema and rebuild command instead of committing generated CSVs.

| Output | Coverage | Contents |
|---|---|---|
| `all_deliveries.csv` | 2008–2026 | Full delivery history with innings and regulation flags |
| `modern_ipl_deliveries.csv` | 2023–2026 | Recent deliveries, both innings retained for traceability |
| `over_snapshots.csv` | 2023–2026 | Eligible first-innings over ends only |
| `model_dataset.csv` | 2023–2026 | Snapshot IDs, engineered features and separate target column |
| `development.csv` | 2023–2025 | Input for analysis, fitting and validation |
| `test_2026.csv` | 2026 | Reserved for the frozen model’s final evaluation |

The archive contains **293 match files from 2023–2026** before first-innings eligibility checks. Record actual eligible counts. Earlier matches can supply historical features but never become training rows. Route development commands to `development.csv` by default. Generate historical features in date order and fit preprocessing separately inside each fold.

## Reference · Shared prediction inputs

The website collects **14 fields**. Vignesh and Mithun should use the same names in the dataset, API and form. The backend supplies the prediction date and season for current matches. Historical replay uses the original match date.

| Group | Field names | Example |
|---|---|---|
| Fixture | `batting_team`, `bowling_team`, `venue` | RCB, CSK, M. Chinnaswamy Stadium |
| State | `overs_completed`, `current_score`, `wickets_lost` | 15, 150, 3 |
| Batter A | `batter_a`, `runs_a`, `balls_a` | Virat Kohli, 78, 45 |
| Batter B | `batter_b`, `runs_b`, `balls_b` | Tim David, 24, 12 |
| Recent form in this innings | `last_5_runs`, `last_5_wickets` | 52, 1 |

Use the last five completed overs or all completed overs if fewer than five have been played. Canonicalise the pair consistently or use symmetric features so swapping the two batter entries has no unintended effect.

**Offline identifiers** — Keep `match_id`, `match_date` and `season` for joins and splitting. Use `(match_id, overs_completed)` as the unique row key.

**Training label** — Calculate `remaining_runs = final_score - current_score`. Exclude both the label and the final score from inputs. Keep match outcome, future dismissals and future bowling assignments out of the model.

### Worked example

At 150/3 after 15 overs, the run-rate projection is 150 ÷ 15 × 20 = **200**. If the model estimates **68** more runs, the forecast is **218**. If the actual total is 212, the model misses by 6 runs and the baseline by 12. These numbers illustrate the calculation.

## Reference · Feature rules and tests

Build one shared feature function for training and prediction. For historical lookups, use only matches played before the current match date. For the live state, use only information through the completed over.

| Group | Candidate features |
|---|---|
| Match | Score, balls left, wickets left, current run rate and recent runs and wickets |
| Batters | Current runs and balls, prior batting average, strike rate and scoring rate in the remaining overs |
| Batting team | Historical runs and wickets in the remaining overs |
| Opposition | Runs conceded and wickets taken in the remaining overs |
| Venue | Typical first-innings total, remaining runs and number of previous matches |

For a prediction after over 15, derive historical features for **overs 16–20**. After over 12, use **overs 13–20**. For sparse data, back off to phase statistics for overs 1–6, 7–15 or 16–20. Prioritise current-season history, then the previous season, then relevant older records and finally a prior league average. Record sample sizes and choose thresholds using validation data.

Use team-level bowling features for manual entry. Individual bowling quotas need a scorecard or additional inputs. Treat zero dismissals or zero balls as missing rates and apply documented fallbacks.

### Calculation guide

| Feature | Calculation |
|---|---|
| Run-rate projection | Current score × 20 ÷ completed overs |
| Wickets in hand | 10 − wickets lost |
| Standard balls left | 6 × (20 − completed overs) |
| Batter average | Prior batter runs ÷ dismissals |
| Batter strike rate | 100 × runs off the bat ÷ balls faced, excluding wides |
| Opposition economy | 6 × bowler-attributable runs ÷ legal balls, excluding byes and leg byes from runs |
| Remaining-over team or venue average | Mean runs added after the same over in earlier eligible innings still active at that point, including later all-outs |
| Predicted total | Current score + maximum of zero and predicted remaining runs |

**Required tests**

- [ ] Changing future deliveries leaves earlier inputs unchanged. Labels may change.
- [ ] Adding a future match leaves all previous historical features unchanged.
- [ ] An unknown batter, new venue, wicket on the last ball and zero balls faced all produce valid inputs.
- [ ] No duplicate snapshot keys or overlapping match IDs across training and evaluation.
- [ ] The same historical snapshot produces identical features offline and through the API.

## Reference · Season splits

| Run | Fit on | Evaluate on | Decision |
|---|---|---|---|
| Validation A | 2023 | 2024 | Compare candidate pipelines |
| Validation B | 2023–2024 | 2025 | Check stability and select settings using both folds |
| Final test | 2023–2025 | 2026 | Report performance of the locked pipeline once |
| Deployment | 2023–2026 | Future matches | Refit for the next season |

## Suggested repository layout

| Path | Purpose |
|---|---|
| `data/raw/` | Original and filtered ZIPs from Mithun’s handoff |
| `data/processed/` | Generated datasets, ignored by Git |
| `src/data/`, `src/features/` | Extraction, cleaning and shared feature functions |
| `src/models/` | Baselines, training, validation and inference |
| `tests/` | Fixtures, leakage checks, model and API tests |
| `results/` | Small evaluation reports and charts |
| `frontend/`, `backend/` | React and FastAPI |
| `docs/` | Field definitions, exclusions and setup instructions |
| `.github/workflows/` | Three pull request checks |

## Data attribution

CricForecast uses IPL match data from [Cricsheet](https://cricsheet.org/downloads/) under the [Open Data Commons Attribution License 1.0](https://opendatacommons.org/licenses/by/1-0/). Preserve the archive's licence and notices, include attribution in the README and website, and retain applicable notices when sharing derived databases. The repository's MIT licence covers original project code separately.
