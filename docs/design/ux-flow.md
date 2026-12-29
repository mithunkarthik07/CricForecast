# CricForecast UI/UX Flow, Wireframes & Interaction Spec (Tasks 5.8–5.10)

This specification defines the user journey, desktop and mobile wireframes, visual design tokens, non-colour chart differentiation, validation rules, and error/loading states for the CricForecast web application.

---

## 1. End-to-End User Flow (Task 5.8)

1. **Choose Navigation / Landing (`Home` or `Predictor`):**
   - From `Home`, user clicks **"Launch Score Predictor"** (or uses top nav: `Home | Predictor | Analytics | Model Performance | About`).
2. **Select Fixture Context (3 fields):**
   - Select `batting_team`, `bowling_team` (must differ from `batting_team`), and `venue`.
3. **Enter Live Match State (3 fields) + Recent Form (2 fields):**
   - `overs_completed` (`1..19`), `current_score` (`>= 0`), `wickets_lost` (`0..9`), `last_5_runs` (`0..current_score`), `last_5_wickets` (`0..wickets_lost`).
4. **Enter Active Batting Pair (6 fields):**
   - `batter_a` (`"Unknown"` option clearly selectable at top of list), `runs_a`, `balls_a`.
   - `batter_b` (`"Unknown"` option clearly selectable; cannot match `batter_a` unless `"Unknown"`), `runs_b`, `balls_b`.
5. **Submit (`Predict Final Score`):**
   - Client validates constraints inline before calling `POST /predict`.
   - Displays:
     - **Predicted Final Score** (primary hero metric)
     - **Predicted Remaining Runs**
     - **Run-Rate Projection (`score × 20 ÷ overs`)**
     - **Difference (`ML Forecast − Run-Rate Projection`, signed `+/- runs`)**
     - **Fallback Warnings** (if any batter is `"Unknown"` or lacks prior history)
     - **Current-Match Over-by-Over Trajectory Chart** — plots *only* predictions recorded during the active session (a single entry at over 15 plots one point `(15, ml_total)` and `(15, rr_total)`).
6. **Update Next Over:**
   - User increments `overs_completed` (e.g., `15 -> 16`), updates `current_score`, `wickets_lost`, batter totals, and `last_5_*`, and clicks **"Update Prediction"**.
   - New point appends to the session trajectory chart.
7. **Reset Match:**
   - Clicking **"New Match / Reset"** clears the recorded trajectory points and resets all 14 fields cleanly.

---

## 2. Desktop & Mobile Wireframes (Task 5.9)

### Desktop (`>= 1024px`, max-width `1200px`, 12-column grid)

```text
+------------------------------------------------------------------------------+
| [CricForecast]   Home   Predictor   Analytics   Model Performance   About    |
+------------------------------------------------------------------------------+
| PREDICTOR                                          [ Model: xgb-v1.0.0 ]     |
+--------------------------------------+---------------------------------------+
| 14-INPUT MATCH FORM (Left 5 cols)    | FORECAST & CHART (Right 7 cols)       |
|                                      |                                       |
| Fixture                              | +----------------+ +----------------+ |
| [ Batting Team v ] [ Bowling Team v ]| | ML PREDICTED   | | RUN-RATE       | |
| [ Venue Selector                  v ]| | TOTAL: 214     | | PROJECTION:200 | |
|                                      | | +64 remaining  | | +14 vs RR      | |
| Match State                          | +----------------+ +----------------+ |
| Overs [ 15 ] Score [ 150 ] Wkts [ 3 ]|                                       |
| Last 5 Runs [ 52 ]  Last 5 Wkts [ 1 ]| [!] Fallback notice (if any)          |
|                                      |                                       |
| Active Batters                       | Over-by-Over Match Trajectory         |
| Batter A [Virat Kohli v] R[78] B[45] |  240 |                                |
| Batter B [Tim David   v] R[24] B[12] |  220 |          * ML Forecast (solid) |
| (includes "Unknown Batter" option)   |  200 |          o Run-Rate   (dashed) |
|                                      |      +-----------------------------+  |
| [ Predict Final Score ] [ New Match ]|        5    10    15    19 (Overs)    |
+--------------------------------------+---------------------------------------+
| Footer: Data from Cricsheet (ODC-By 1.0) · Code MIT · Repo Link             |
+------------------------------------------------------------------------------+
```

### Mobile (`< 768px`, single-column stacked layout)

```text
+----------------------------------+
| [CricForecast]           [Menu]  |
+----------------------------------+
| Fixture (Stacked Inputs)         |
| Batting Team  [ ...          v ] |
| Bowling Team  [ ...          v ] |
| Venue         [ ...          v ] |
|                                  |
| Match State (2-col mini grid)    |
| Overs [ 15 ]   Wickets [ 3 ]     |
| Score [ 150 ]  Last 5 R [ 52 ]   |
| Last 5 W [ 1 ]                   |
|                                  |
| Batters (Stacked Cards)          |
| A: [Virat Kohli v] R[78] B[45]   |
| B: [Tim David   v] R[24] B[12]   |
|                                  |
| [   Predict Final Score   ]      |
| [   New Match / Reset     ]      |
+----------------------------------+
| ML Total: 214  (+64 rem)         |
| Run-Rate: 200  (+14 vs RR)       |
| [Trajectory Chart - full width]  |
+----------------------------------+
| Footer: Cricsheet ODC-By 1.0     |
+----------------------------------+
```

### Other Pages (Consistent Shell)
- **Home:** Project pitch, key metrics summary (`18.33` held-out 2026 MAE vs `27.42` run-rate baseline), and primary CTA to `/predictor`.
- **Analytics:** Team, venue, and player filters backed by `GET /analytics` and `GET /options`, showing EDA highlights and top correlated features.
- **Model Performance:** Validation comparison (`2024` & `2025` folds across Linear, KNN, Random Forest, XGBoost, Baseline) clearly separated from locked **2026 held-out test** metrics and `2023–2026` production refit metadata.
- **About:** Methodology summary, Cricsheet ODC-By 1.0 attribution, MIT licence note, and GitHub repository link.

---

## 3. Visual Tokens & Non-Colour Accessibility (Task 5.9)

| Token | Value | Usage |
|---|---|---|
| Primary Font | `'Inter', system-ui, sans-serif` | Headings, labels, body copy |
| Numeric / Stat Font | `'JetBrains Mono', ui-monospace, monospace` (with `tabular-nums`) | Scores, overs, MAE/RMSE, deltas |
| Primary Accent | `#0F766E` (Deep Teal) | Primary CTA, ML Forecast series |
| Secondary / Baseline | `#64748B` (Slate 500) | Run-Rate Projection series, secondary labels |
| Surface / Card | `#FFFFFF` on `#F8FAFC` background, `#E2E8F0` border | High-contrast light cards |
| Warning / Fallback | `#B45309` text on `#FEF3C7` background | Unknown-batter / sparse-history banners |
| Error | `#B91C1C` text on `#FEE2E2` background | Field validation & API errors |

### Distinguishing ML Forecast vs. Run-Rate Projection Without Colour
1. **Chart line style:** ML Forecast uses a **solid line (`strokeDasharray="0"`)**; Run-Rate Projection uses a **dashed line (`strokeDasharray="6 4"`)**.
2. **Chart point markers:** ML Forecast uses **filled circles (`●`)**; Run-Rate Projection uses **hollow squares (`□`)**.
3. **Direct labels & badges:** Every KPI card and tooltip explicitly prefixes `"ML Forecast:"` vs. `"Run-Rate (Score × 20 / Overs):"` and displays the signed difference (`+14 vs Run-Rate` or `-6 vs Run-Rate`).

---

## 4. Validation Messages, Loading States & Sample Walkthrough (Task 5.10)

### Field-Level Validation Messages (Client & FastAPI `422`)
| Rule | Field(s) | Exact Message |
|---|---|---|
| Identical teams | `bowling_team` | `"Bowling team must be different from batting team."` |
| Duplicate known batters | `batter_b` | `"Batter B must be different from Batter A unless marked Unknown."` |
| Overs out of range / finished | `overs_completed` | `"Completed overs must be between 1 and 19 (20 overs means innings finished)."` |
| Wickets finished / out of range | `wickets_lost` | `"Wickets lost must be between 0 and 9 (10 wickets means innings finished)."` |
| Negative numbers | `current_score`, `runs_*`, `balls_*`, `last_5_*` | `"Value must be 0 or greater."` |
| Recent runs > score | `last_5_runs` | `"Last 5 overs runs cannot exceed current score."` |
| Recent wickets > wickets lost | `last_5_wickets` | `"Last 5 overs wickets cannot exceed total wickets lost."` |

### Loading, Empty, Missing-Player & Error States
- **Loading:** Disable submit button, display `"Calculating forecast..."` spinner inside button, keep previous chart/cards visible with muted opacity until response arrives.
- **Empty Trajectory State:** Before first submission, chart card shows `"Enter the current over state and click Predict Final Score to plot your first point."`
- **Unknown / Missing Player Behaviour:** Selecting `"Unknown"` (or typing a debutant not in Cricsheet history) succeeds (`200 OK`) and surfaces a non-blocking amber banner using the API's `warnings` array (e.g., `"Unknown batter selected; using league fallback priors for display parity."`).
- **Missing Model / API Outage (`503` or network error):** Display non-destructive error alert: `"Prediction service unavailable: model artifact not loaded. Please retry or check /health."` (preserves user's form inputs).

### Worked Sample Walkthrough (Over 15)
- **Inputs:** `Royal Challengers Bengaluru` vs `Chennai Super Kings` at `M. Chinnaswamy Stadium`, `overs_completed=15`, `current_score=150`, `wickets_lost=3`, `Virat Kohli 78(45)`, `Tim David 24(12)`, `last_5_runs=52`, `last_5_wickets=1`.
- **Expected Output Shapes:**
  - `run_rate_projection`: `150 × 20 / 15 = 200.0`
  - `predicted_remaining_runs`: `>= 0` (model output from `cricforecast-xgb-v1.0.0`)
  - `predicted_final_score`: `150 + predicted_remaining_runs`
  - `difference_vs_run_rate`: `predicted_final_score - 200.0`
  - Trajectory chart plots **1 point** at `x = 15`.
