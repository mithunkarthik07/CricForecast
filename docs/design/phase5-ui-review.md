# Phase 5 Desktop & Mobile UI/UX Review (Task 5.16)

Reviewed `frontend/` (`HomePage`, `PredictorPage`, `AnalyticsPage`, `PerformancePage`, `AboutPage`, `ProgressionChart`, `styles.css`, and `api/client.ts`) against `docs/design/ux-flow.md` and `docs/api.md`.

## What Works Well
- **All 5 pages implemented:** `Home`, `Predictor`, `Analytics`, `Model Performance`, and `About`.
- **Non-colour chart differentiation (`ProgressionChart.tsx`):** ML Forecast uses a solid line with circle markers, while Run-Rate uses a dashed line with distinct markers; plots only overs recorded in the current session and clears on `Reset Match`.
- **Responsive CSS breakpoints (`styles.css`):** Desktop 2-column `.predictor-layout` collapses cleanly to 1-column at `<= 900px`, and `.field-grid` collapses to 1-column at `<= 560px` with `.table-scroll` horizontal overflow protection.
- **Accessibility & Attribution:** Every input pairs `<label htmlFor>` with `id`, `role="alert"` / `role="status"` are used for errors/loading, `"Unknown"` batter option is clearly labeled, and Cricsheet ODC-By 1.0 + repository link appear in the footer.

## Issues Found & Action Items

1. **`fallback_warnings` vs `warnings` response key (Fixed in Backend):**
   - `PredictorPage.tsx` reads `result.fallback_warnings`, whereas `docs/api.md` used `warnings`.
   - **Action taken:** Updated `backend/schemas.py` and `backend/service.py` to return both `warnings` and `fallback_warnings` so the frontend renders notices cleanly without breaking.
2. **Default batter names in `PredictorPage.tsx` (`INITIAL_FORM`) vs `/options` (`Vignesh`):**
   - `INITIAL_FORM` sets `batter_a: "Virat Kohli"` and `batter_b: "Tim David"`, while Cricsheet `/options` returns `"V Kohli"` and `"TH David"`. Once `/options` loads, those `<select>` values no longer match an `<option>`, causing browsers to revert to `"Unknown"` or trigger fallback warnings.
   - **Suggested fix:** Use `"V Kohli"` and `"TH David"` in `INITIAL_FORM` (or match `/options` dynamically).
3. **`client.ts` error parsing & live API defaults (`Vignesh`):**
   - `requestPrediction` passes raw `await res.text()` into `new Error(...)` when FastAPI returns `422`, rather than extracting `detail.field_errors`. Also, `AnalyticsPage` and `PerformancePage` currently read `mockData.ts` instead of `GET /analytics` and `GET /evaluation`.
4. **Mobile post-submit focus (`<= 560px`, `Vignesh`):**
   - On narrow mobile screens, the 14-field form pushes the forecast results card below the fold; scrolling/focusing `#prediction-results` after submission will make mobile updates much smoother.
