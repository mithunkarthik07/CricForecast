import { FormEvent, useEffect, useState } from "react";
import { Minus, Plus, RotateCcw, Zap } from "lucide-react";
import { fetchOptions, requestPrediction } from "../api/client";
import { BatterSelector } from "../components/BatterSelector";
import { MatchScoreboard } from "../components/MatchScoreboard";
import { ProgressionChart } from "../components/ProgressionChart";
import { TeamBadge } from "../components/TeamBadge";
import { DEFAULT_OPTIONS } from "../data/mockData";
import {
  OptionsResponse,
  PredictionRequest,
  PredictionResponse,
  TimelinePoint,
  ValidationErrors,
} from "../types";
import { maxBallsForOvers, validatePredictionRequest } from "../validation";

const INITIAL_FORM: PredictionRequest = {
  batting_team: "Royal Challengers Bengaluru",
  bowling_team: "Chennai Super Kings",
  venue: "M. Chinnaswamy Stadium",
  overs_completed: 15,
  current_score: 150,
  wickets_lost: 3,
  batter_a: "V Kohli",
  runs_a: 78,
  balls_a: 45,
  batter_b: "TH David",
  runs_b: 24,
  balls_b: 12,
};

export interface PredictorTransferState extends Partial<PredictionRequest> {
  _nonce?: number;
}

type NumericField =
  | "overs_completed"
  | "current_score"
  | "wickets_lost"
  | "runs_a"
  | "balls_a"
  | "runs_b"
  | "balls_b";

function makeDrafts(f: PredictionRequest): Record<NumericField, string> {
  return {
    overs_completed: String(f.overs_completed),
    current_score: String(f.current_score),
    wickets_lost: String(f.wickets_lost),
    runs_a: String(f.runs_a),
    balls_a: String(f.balls_a),
    runs_b: String(f.runs_b),
    balls_b: String(f.balls_b),
  };
}

function formatSR(runs: number, balls: number): string {
  if (!Number.isFinite(runs) || !Number.isFinite(balls) || balls <= 0) return "0.0";
  return ((runs / balls) * 100).toFixed(1);
}

export function PredictorPage({ preset }: { preset?: PredictorTransferState }) {
  const [options, setOptions] = useState<OptionsResponse>(DEFAULT_OPTIONS);
  const [form, setForm] = useState<PredictionRequest>(() => ({
    ...INITIAL_FORM,
    ...(preset?.batting_team ? { batting_team: preset.batting_team } : {}),
    ...(preset?.bowling_team ? { bowling_team: preset.bowling_team } : {}),
    ...(preset?.venue ? { venue: preset.venue } : {}),
    ...(typeof preset?.overs_completed === "number"
      ? { overs_completed: preset.overs_completed }
      : {}),
    ...(typeof preset?.current_score === "number" ? { current_score: preset.current_score } : {}),
    ...(typeof preset?.wickets_lost === "number" ? { wickets_lost: preset.wickets_lost } : {}),
    ...(preset?.batter_a ? { batter_a: preset.batter_a } : {}),
    ...(typeof preset?.runs_a === "number" ? { runs_a: preset.runs_a } : {}),
    ...(typeof preset?.balls_a === "number" ? { balls_a: preset.balls_a } : {}),
    ...(preset?.batter_b ? { batter_b: preset.batter_b } : {}),
    ...(typeof preset?.runs_b === "number" ? { runs_b: preset.runs_b } : {}),
    ...(typeof preset?.balls_b === "number" ? { balls_b: preset.balls_b } : {}),
  }));
  const [numDrafts, setNumDrafts] = useState<Record<NumericField, string>>(() => makeDrafts(form));
  const [lastSubmitted, setLastSubmitted] = useState<PredictionRequest | null>(null);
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

  useEffect(() => {
    if (!preset) return;
    const next: PredictionRequest = {
      ...INITIAL_FORM,
      ...(preset.batting_team ? { batting_team: preset.batting_team } : {}),
      ...(preset.bowling_team ? { bowling_team: preset.bowling_team } : {}),
      ...(preset.venue ? { venue: preset.venue } : {}),
      ...(typeof preset.overs_completed === "number"
        ? { overs_completed: preset.overs_completed }
        : {}),
      ...(typeof preset.current_score === "number" ? { current_score: preset.current_score } : {}),
      ...(typeof preset.wickets_lost === "number" ? { wickets_lost: preset.wickets_lost } : {}),
      ...(preset.batter_a ? { batter_a: preset.batter_a } : {}),
      ...(typeof preset.runs_a === "number" ? { runs_a: preset.runs_a } : {}),
      ...(typeof preset.balls_a === "number" ? { balls_a: preset.balls_a } : {}),
      ...(preset.batter_b ? { batter_b: preset.batter_b } : {}),
      ...(typeof preset.runs_b === "number" ? { runs_b: preset.runs_b } : {}),
      ...(typeof preset.balls_b === "number" ? { balls_b: preset.balls_b } : {}),
    };
    setForm(next);
    setNumDrafts(makeDrafts(next));
    setErrors({});
    setApiError(null);
    setResult(null);
    setLastSubmitted(null);
    setTimeline([]);
  }, [preset?._nonce]);

  const updateField = <K extends keyof PredictionRequest>(key: K, value: PredictionRequest[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const updateNumericField = (key: NumericField, raw: string) => {
    const cleaned = raw === "" ? "" : raw.replace(/^0+(?=\d)/, "");
    setNumDrafts((prev) => ({ ...prev, [key]: cleaned }));
    const parsed = cleaned === "" ? Number.NaN : Number(cleaned);
    const nextForm = { ...form, [key]: parsed };
    setForm(nextForm);

    if (key === "overs_completed" || key === "balls_a" || key === "balls_b") {
      const liveErrors = validatePredictionRequest(nextForm);
      setErrors((prev) => ({
        ...prev,
        overs_completed: liveErrors.overs_completed,
        balls_a: liveErrors.balls_a,
        balls_b: liveErrors.balls_b,
      }));
    } else {
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const stepNumeric = (key: NumericField, delta: number, min: number, max?: number) => {
    const current = Number.isFinite(form[key]) ? form[key] : min;
    const rawNext = current + delta;
    const clamped =
      typeof max === "number" ? Math.min(max, Math.max(min, rawNext)) : Math.max(min, rawNext);
    updateNumericField(key, String(clamped));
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
      setLastSubmitted(form);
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
    setNumDrafts(makeDrafts(INITIAL_FORM));
    setLastSubmitted(null);
    setErrors({});
    setApiError(null);
    setResult(null);
    setTimeline([]);
  };

  const isStale = Boolean(
    result && lastSubmitted && JSON.stringify(form) !== JSON.stringify(lastSubmitted)
  );
  const maxBatterBalls = maxBallsForOvers(form.overs_completed);
  const errorMessages = Object.values(errors).filter(Boolean);

  const submittedOvers = lastSubmitted?.overs_completed ?? form.overs_completed;
  const remOvers = Math.max(1, 20 - Math.max(1, Math.min(19, submittedOvers)));
  const remRate = result ? Math.max(0, result.predicted_remaining_runs) / remOvers : null;
  const diff = result ? result.predicted_final_score - result.run_rate_projection : null;

  return (
    <div className="predictor-page-root" aria-labelledby="predictor-heading">
      <h1 id="predictor-heading" className="sr-only">
        First-Innings Score Predictor
      </h1>

      {/* A. FULL-WIDTH CINEMATIC STADIUM SCOREBOARD BANNER */}
      <MatchScoreboard form={form} result={result} loading={loading} isStale={isStale} />

      {/* B. THREE-COLUMN WHITE MATCH CONTROLS */}
      <section className="predictor-controls-band" aria-label="Match inputs">
        <form className="container" onSubmit={handleSubmit} noValidate>
          <div className="controls-topbar">
            <div>
              <span className="kicker-orange">Match inputs</span>
              <p className="controls-sub">
                Edit any of the 12 match-state fields at the end of completed overs 1–19.
              </p>
            </div>
            <button type="button" className="btn-reset-light" onClick={handleReset}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset Match</span>
            </button>
          </div>

          <div className="controls-3col">
            {/* Column 1: Fixture */}
            <fieldset className="ctrl-col">
              <legend>Fixture</legend>

              <div className="field-light">
                <div className="label-with-badge">
                  <TeamBadge team={form.batting_team} size="sm" />
                  <label htmlFor="batting_team">Batting Team</label>
                </div>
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
                {errors.batting_team && (
                  <span className="field-error-light">{errors.batting_team}</span>
                )}
              </div>

              <div className="field-light">
                <div className="label-with-badge">
                  <TeamBadge team={form.bowling_team} size="sm" />
                  <label htmlFor="bowling_team">Bowling Team</label>
                </div>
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
                {errors.bowling_team && (
                  <span className="field-error-light">{errors.bowling_team}</span>
                )}
              </div>

              <div className="field-light">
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
                {errors.venue && <span className="field-error-light">{errors.venue}</span>}
              </div>
            </fieldset>

            {/* Column 2: Innings with +/- Stepper Controls */}
            <fieldset className="ctrl-col">
              <legend>Innings</legend>

              <div className="field-light">
                <label htmlFor="overs_completed">Overs Completed (1–19)</label>
                <div className="stepper-input">
                  <button
                    type="button"
                    aria-label="Decrement overs"
                    onClick={() => stepNumeric("overs_completed", -1, 1, 19)}
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <input
                    id="overs_completed"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={19}
                    value={numDrafts.overs_completed}
                    onChange={(e) => updateNumericField("overs_completed", e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Increment overs"
                    onClick={() => stepNumeric("overs_completed", 1, 1, 19)}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                {errors.overs_completed && (
                  <span className="field-error-light">{errors.overs_completed}</span>
                )}
              </div>

              <div className="field-light">
                <label htmlFor="current_score">Current Score</label>
                <div className="stepper-input">
                  <button
                    type="button"
                    aria-label="Decrement score"
                    onClick={() => stepNumeric("current_score", -1, 0)}
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <input
                    id="current_score"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={numDrafts.current_score}
                    onChange={(e) => updateNumericField("current_score", e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Increment score"
                    onClick={() => stepNumeric("current_score", 1, 0)}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                {errors.current_score && (
                  <span className="field-error-light">{errors.current_score}</span>
                )}
              </div>

              <div className="field-light">
                <label htmlFor="wickets_lost">Wickets Lost (0–9)</label>
                <div className="stepper-input">
                  <button
                    type="button"
                    aria-label="Decrement wickets"
                    onClick={() => stepNumeric("wickets_lost", -1, 0, 9)}
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <input
                    id="wickets_lost"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={9}
                    value={numDrafts.wickets_lost}
                    onChange={(e) => updateNumericField("wickets_lost", e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Increment wickets"
                    onClick={() => stepNumeric("wickets_lost", 1, 0, 9)}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                {errors.wickets_lost && (
                  <span className="field-error-light">{errors.wickets_lost}</span>
                )}
              </div>
            </fieldset>

            {/* Column 3: Active Batters Editable Scorecard Table */}
            <fieldset className="ctrl-col ctrl-col-wide">
              <legend>Active Batters</legend>

              <div className="scorecard-table-wrap">
                <table className="scorecard-table">
                  <thead>
                    <tr>
                      <th>Batter</th>
                      <th>Runs</th>
                      <th>Balls</th>
                      <th className="num-col">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <BatterSelector
                          id="batter_a"
                          label="Batter A"
                          searchLabel="Search Batter A"
                          value={form.batter_a}
                          players={options.players}
                          onChange={(val) => updateField("batter_a", val)}
                          error={errors.batter_a}
                        />
                      </td>
                      <td>
                        <input
                          id="runs_a"
                          aria-label="Batter A Runs"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          className="sc-num-input tabular-nums"
                          value={numDrafts.runs_a}
                          onChange={(e) => updateNumericField("runs_a", e.target.value)}
                        />
                        {errors.runs_a && (
                          <span className="field-error-light">{errors.runs_a}</span>
                        )}
                      </td>
                      <td>
                        <input
                          id="balls_a"
                          aria-label="Batter A Balls"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={maxBatterBalls}
                          className="sc-num-input tabular-nums"
                          value={numDrafts.balls_a}
                          onChange={(e) => updateNumericField("balls_a", e.target.value)}
                        />
                        {errors.balls_a && (
                          <span className="field-error-light">{errors.balls_a}</span>
                        )}
                      </td>
                      <td className="num-col sc-sr tabular-nums">
                        {formatSR(form.runs_a, form.balls_a)}
                      </td>
                    </tr>

                    <tr>
                      <td>
                        <BatterSelector
                          id="batter_b"
                          label="Batter B"
                          searchLabel="Search Batter B"
                          value={form.batter_b}
                          players={options.players}
                          onChange={(val) => updateField("batter_b", val)}
                          error={errors.batter_b}
                        />
                      </td>
                      <td>
                        <input
                          id="runs_b"
                          aria-label="Batter B Runs"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          className="sc-num-input tabular-nums"
                          value={numDrafts.runs_b}
                          onChange={(e) => updateNumericField("runs_b", e.target.value)}
                        />
                        {errors.runs_b && (
                          <span className="field-error-light">{errors.runs_b}</span>
                        )}
                      </td>
                      <td>
                        <input
                          id="balls_b"
                          aria-label="Batter B Balls"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={maxBatterBalls}
                          className="sc-num-input tabular-nums"
                          value={numDrafts.balls_b}
                          onChange={(e) => updateNumericField("balls_b", e.target.value)}
                        />
                        {errors.balls_b && (
                          <span className="field-error-light">{errors.balls_b}</span>
                        )}
                      </td>
                      <td className="num-col sc-sr tabular-nums">
                        {formatSR(form.runs_b, form.balls_b)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="predict-action-row">
                <button
                  type="submit"
                  className="btn-orange btn-predict-compact"
                  disabled={loading}
                >
                  <Zap size={15} aria-hidden="true" />
                  <span>{loading ? "Predicting..." : "Predict Final Score"}</span>
                </button>
                {result && (
                  <span className="model-src-light tabular-nums">
                    {result.source === "api" ? "Live FastAPI" : "Offline Preview"} ·{" "}
                    {result.model_version}
                  </span>
                )}
              </div>
            </fieldset>
          </div>

          {errorMessages.length > 0 && (
            <div className="alert-light-error" role="alert">
              Fix the highlighted match input error(s) before predicting ({errorMessages.length}).
            </div>
          )}

          {apiError && (
            <div className="alert-light-error" role="alert">
              {apiError}
            </div>
          )}

          {result && result.fallback_warnings.length > 0 && (
            <ul className="warning-light-list" aria-label="Fallback notices">
              {result.fallback_warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </form>
      </section>

      {/* C. LIGHT-ORANGE FORECAST COMPARISON STRIP */}
      {result && (
        <section
          className="forecast-compare-strip"
          aria-label="Forecast comparison summary"
        >
          <div className="container forecast-compare-grid tabular-nums">
            <div className="fc-cell">
              <span className="fc-label">Predicted remaining runs</span>
              <strong className="fc-value" data-testid="predicted-remaining">
                +{Math.round(result.predicted_remaining_runs)} runs
              </strong>
            </div>
            <div className="fc-cell">
              <span className="fc-label">Difference vs run-rate projection</span>
              <strong className="fc-value text-orange">
                {diff !== null && diff >= 0 ? `+${diff.toFixed(1)}` : diff?.toFixed(1)} runs
              </strong>
            </div>
            <div className="fc-cell">
              <span className="fc-label">Expected remaining scoring rate</span>
              <strong className="fc-value" data-testid="projected-rem-rate">
                {remRate?.toFixed(2)} RPO
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* D. FULL-WIDTH WHITE FORECAST PROGRESSION CHART */}
      <section className="predictor-progression-band" aria-labelledby="prog-heading">
        <div className="container">
          <div className="prog-head-row">
            <div>
              <span className="kicker-orange">In-match session</span>
              <h2 id="prog-heading">Forecast Progression</h2>
              <p className="text-muted-dark">
                Only overs submitted during this session are plotted. Reset Match clears history.
              </p>
            </div>
          </div>
          <ProgressionChart points={timeline} />
        </div>
      </section>
    </div>
  );
}
