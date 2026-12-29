import { FormEvent, useEffect, useState } from "react";
import { fetchOptions, requestPrediction } from "../api/client";
import { ProgressionChart } from "../components/ProgressionChart";
import { DEFAULT_OPTIONS, UNKNOWN_BATTER_LABEL } from "../data/mockData";
import {
  OptionsResponse,
  PredictionRequest,
  PredictionResponse,
  TimelinePoint,
  ValidationErrors,
} from "../types";
import { validatePredictionRequest } from "../validation";

const INITIAL_FORM: PredictionRequest = {
  batting_team: "Royal Challengers Bengaluru",
  bowling_team: "Chennai Super Kings",
  venue: "M. Chinnaswamy Stadium",
  overs_completed: 15,
  current_score: 150,
  wickets_lost: 3,
  batter_a: "Virat Kohli",
  runs_a: 78,
  balls_a: 45,
  batter_b: "Tim David",
  runs_b: 24,
  balls_b: 12,
  last_5_runs: 52,
  last_5_wickets: 1,
};

export function PredictorPage() {
  const [options, setOptions] = useState<OptionsResponse>(DEFAULT_OPTIONS);
  const [form, setForm] = useState<PredictionRequest>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);

  useEffect(() => {
    let active = true;
    fetchOptions().then((opts) => {
      if (active) setOptions(opts);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateField = <K extends keyof PredictionRequest>(key: K, value: PredictionRequest[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const validationErrors = validatePredictionRequest(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await requestPrediction(form);
      setResult(response);
      setTimeline((prev) => {
        const filtered = prev.filter((pt) => pt.overs_completed !== form.overs_completed);
        return [
          ...filtered,
          {
            overs_completed: form.overs_completed,
            current_score: form.current_score,
            wickets_lost: form.wickets_lost,
            predicted_final_score: response.predicted_final_score,
            run_rate_projection: response.run_rate_projection,
          },
        ].sort((a, b) => a.overs_completed - b.overs_completed);
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to fetch prediction.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setApiError(null);
    setResult(null);
    setTimeline([]);
  };

  const diff = result ? result.predicted_final_score - result.run_rate_projection : 0;

  return (
    <section className="page-section" aria-labelledby="predictor-heading">
      <div className="section-header">
        <div>
          <h1 id="predictor-heading">First-Innings Score Predictor</h1>
          <p className="muted">
            Enter the 14 match-state fields at the end of any completed over (1–19).
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleReset}>
          Reset Match
        </button>
      </div>

      <div className="predictor-layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-group">
            <legend>1. Fixture &amp; Venue</legend>
            <div className="field-grid">
              <div className="field">
                <label htmlFor="batting_team">Batting Team</label>
                <select
                  id="batting_team"
                  value={form.batting_team}
                  onChange={(e) => updateField("batting_team", e.target.value)}
                >
                  {options.teams.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {errors.batting_team && <span className="field-error">{errors.batting_team}</span>}
              </div>

              <div className="field">
                <label htmlFor="bowling_team">Bowling Team</label>
                <select
                  id="bowling_team"
                  value={form.bowling_team}
                  onChange={(e) => updateField("bowling_team", e.target.value)}
                >
                  {options.teams.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {errors.bowling_team && <span className="field-error">{errors.bowling_team}</span>}
              </div>

              <div className="field field-full">
                <label htmlFor="venue">Venue</label>
                <select
                  id="venue"
                  value={form.venue}
                  onChange={(e) => updateField("venue", e.target.value)}
                >
                  {options.venues.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                {errors.venue && <span className="field-error">{errors.venue}</span>}
              </div>
            </div>
          </fieldset>

          <fieldset className="form-group">
            <legend>2. Match State</legend>
            <div className="field-grid three-col">
              <div className="field">
                <label htmlFor="overs_completed">Overs Completed (1–19)</label>
                <input
                  id="overs_completed"
                  type="number"
                  min={1}
                  max={19}
                  value={form.overs_completed}
                  onChange={(e) => updateField("overs_completed", Number(e.target.value))}
                />
                {errors.overs_completed && (
                  <span className="field-error">{errors.overs_completed}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="current_score">Current Score</label>
                <input
                  id="current_score"
                  type="number"
                  min={0}
                  value={form.current_score}
                  onChange={(e) => updateField("current_score", Number(e.target.value))}
                />
                {errors.current_score && (
                  <span className="field-error">{errors.current_score}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="wickets_lost">Wickets Lost (0–9)</label>
                <input
                  id="wickets_lost"
                  type="number"
                  min={0}
                  max={9}
                  value={form.wickets_lost}
                  onChange={(e) => updateField("wickets_lost", Number(e.target.value))}
                />
                {errors.wickets_lost && <span className="field-error">{errors.wickets_lost}</span>}
              </div>
            </div>
          </fieldset>

          <fieldset className="form-group">
            <legend>3. Active Batters</legend>
            <div className="field-grid three-col">
              <div className="field">
                <label htmlFor="batter_a">Batter A</label>
                <select
                  id="batter_a"
                  value={form.batter_a}
                  onChange={(e) => updateField("batter_a", e.target.value)}
                >
                  <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
                  {options.players.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                {errors.batter_a && <span className="field-error">{errors.batter_a}</span>}
              </div>
              <div className="field">
                <label htmlFor="runs_a">Batter A Runs</label>
                <input
                  id="runs_a"
                  type="number"
                  min={0}
                  value={form.runs_a}
                  onChange={(e) => updateField("runs_a", Number(e.target.value))}
                />
                {errors.runs_a && <span className="field-error">{errors.runs_a}</span>}
              </div>
              <div className="field">
                <label htmlFor="balls_a">Batter A Balls</label>
                <input
                  id="balls_a"
                  type="number"
                  min={0}
                  value={form.balls_a}
                  onChange={(e) => updateField("balls_a", Number(e.target.value))}
                />
                {errors.balls_a && <span className="field-error">{errors.balls_a}</span>}
              </div>

              <div className="field">
                <label htmlFor="batter_b">Batter B</label>
                <select
                  id="batter_b"
                  value={form.batter_b}
                  onChange={(e) => updateField("batter_b", e.target.value)}
                >
                  <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
                  {options.players.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                {errors.batter_b && <span className="field-error">{errors.batter_b}</span>}
              </div>
              <div className="field">
                <label htmlFor="runs_b">Batter B Runs</label>
                <input
                  id="runs_b"
                  type="number"
                  min={0}
                  value={form.runs_b}
                  onChange={(e) => updateField("runs_b", Number(e.target.value))}
                />
                {errors.runs_b && <span className="field-error">{errors.runs_b}</span>}
              </div>
              <div className="field">
                <label htmlFor="balls_b">Batter B Balls</label>
                <input
                  id="balls_b"
                  type="number"
                  min={0}
                  value={form.balls_b}
                  onChange={(e) => updateField("balls_b", Number(e.target.value))}
                />
                {errors.balls_b && <span className="field-error">{errors.balls_b}</span>}
              </div>
            </div>
          </fieldset>

          <fieldset className="form-group">
            <legend>4. Recent Form (Last 5 Overs)</legend>
            <div className="field-grid">
              <div className="field">
                <label htmlFor="last_5_runs">Last 5 Overs Runs</label>
                <input
                  id="last_5_runs"
                  type="number"
                  min={0}
                  value={form.last_5_runs}
                  onChange={(e) => updateField("last_5_runs", Number(e.target.value))}
                />
                {errors.last_5_runs && <span className="field-error">{errors.last_5_runs}</span>}
              </div>
              <div className="field">
                <label htmlFor="last_5_wickets">Last 5 Overs Wickets</label>
                <input
                  id="last_5_wickets"
                  type="number"
                  min={0}
                  max={9}
                  value={form.last_5_wickets}
                  onChange={(e) => updateField("last_5_wickets", Number(e.target.value))}
                />
                {errors.last_5_wickets && (
                  <span className="field-error">{errors.last_5_wickets}</span>
                )}
              </div>
            </div>
          </fieldset>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Predicting..." : "Predict Final Score"}
            </button>
          </div>
        </form>

        <div className="results-column">
          {apiError && (
            <div className="alert alert-error" role="alert">
              {apiError}
            </div>
          )}

          {!result && !loading && (
            <div className="card empty-state" data-testid="prediction-empty">
              Submit the match state to compare the ML forecast against the Run-Rate projection.
            </div>
          )}

          {loading && (
            <div className="card empty-state" role="status">
              Calculating first-innings projection...
            </div>
          )}

          {result && !loading && (
            <div className="card results-card" data-testid="prediction-results">
              <div className="results-header">
                <h2>Forecast Output</h2>
                <span className="badge">
                  {result.source === "api" ? "Live FastAPI" : "Mock Mode"} · {result.model_version}
                </span>
              </div>

              <div className="kpi-grid two-col">
                <div className="kpi-card highlight">
                  <span className="kpi-label">ML Predicted Total</span>
                  <strong className="kpi-value" data-testid="predicted-total">
                    {Math.round(result.predicted_final_score)}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Predicted Remaining Runs</span>
                  <strong className="kpi-value" data-testid="predicted-remaining">
                    +{Math.round(result.predicted_remaining_runs)}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Run-Rate Projection (CRR × 20)</span>
                  <strong className="kpi-value" data-testid="run-rate-projection">
                    {Math.round(result.run_rate_projection)}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">ML vs Run-Rate Difference</span>
                  <strong className="kpi-value" data-testid="projection-diff">
                    {diff >= 0 ? `▲ +${diff.toFixed(1)}` : `▼ ${diff.toFixed(1)}`}
                  </strong>
                </div>
              </div>

              {result.fallback_warnings.length > 0 && (
                <ul className="warning-list" aria-label="Fallback notices">
                  {result.fallback_warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="card">
            <h2>In-Match Forecast Progression</h2>
            <p className="muted">
              Plots only overs recorded during this match session. Reset Match clears the chart.
            </p>
            <ProgressionChart points={timeline} />
          </div>
        </div>
      </div>
    </section>
  );
}
