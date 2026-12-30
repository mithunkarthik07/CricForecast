import { FormEvent, useEffect, useMemo, useState } from "react";
import { RotateCcw, Search, X, Zap } from "lucide-react";
import { fetchOptions, requestPrediction } from "../api/client";
import { MatchScoreboard } from "../components/MatchScoreboard";
import { PredictionResult } from "../components/PredictionResult";
import { ProgressionChart } from "../components/ProgressionChart";
import { DEFAULT_OPTIONS, UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { getTeamIdentity } from "../data/teams";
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

type NumericField =
  | "overs_completed"
  | "current_score"
  | "wickets_lost"
  | "runs_a"
  | "balls_a"
  | "runs_b"
  | "balls_b";

function makeInitialDrafts(): Record<NumericField, string> {
  return {
    overs_completed: String(INITIAL_FORM.overs_completed),
    current_score: String(INITIAL_FORM.current_score),
    wickets_lost: String(INITIAL_FORM.wickets_lost),
    runs_a: String(INITIAL_FORM.runs_a),
    balls_a: String(INITIAL_FORM.balls_a),
    runs_b: String(INITIAL_FORM.runs_b),
    balls_b: String(INITIAL_FORM.balls_b),
  };
}

function formatStrikeRate(runs: number, balls: number): string {
  if (!Number.isFinite(runs) || !Number.isFinite(balls) || balls <= 0) return "0.0 (New)";
  return ((runs / balls) * 100).toFixed(1);
}

export function PredictorPage() {
  const [options, setOptions] = useState<OptionsResponse>(DEFAULT_OPTIONS);
  const [form, setForm] = useState<PredictionRequest>(INITIAL_FORM);
  const [numDrafts, setNumDrafts] = useState<Record<NumericField, string>>(makeInitialDrafts);
  const [lastSubmitted, setLastSubmitted] = useState<PredictionRequest | null>(null);
  const [playerSearch, setPlayerSearch] = useState("");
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

  const { filteredPlayers, matchedPlayerCount } = useMemo(() => {
    const terms = playerSearch
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const matched =
      terms.length > 0
        ? options.players.filter((p) => {
            const lower = p.toLowerCase();
            return terms.some((term) => lower.includes(term));
          })
        : options.players;

    const base = terms.length > 0 && matched.length === 0 ? options.players : matched;
    // Always preserve currently selected players so native <select> remains consistent
    const required = new Set<string>();
    if (form.batter_a && form.batter_a !== UNKNOWN_BATTER_LABEL) required.add(form.batter_a);
    if (form.batter_b && form.batter_b !== UNKNOWN_BATTER_LABEL) required.add(form.batter_b);
    return {
      filteredPlayers: Array.from(new Set([...Array.from(required), ...base])),
      matchedPlayerCount: matched.length,
    };
  }, [options.players, playerSearch, form.batter_a, form.batter_b]);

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
    setNumDrafts(makeInitialDrafts());
    setLastSubmitted(null);
    setPlayerSearch("");
    setErrors({});
    setApiError(null);
    setResult(null);
    setTimeline([]);
  };

  const isStale = Boolean(
    result && lastSubmitted && JSON.stringify(form) !== JSON.stringify(lastSubmitted)
  );

  const batIdentity = getTeamIdentity(form.batting_team);
  const bowlIdentity = getTeamIdentity(form.bowling_team);
  const maxBatterBalls = maxBallsForOvers(form.overs_completed);
  const errorMessages = Object.values(errors).filter(Boolean);

  return (
    <section className="page-section" aria-labelledby="predictor-heading">
      <div className="section-header">
        <div>
          <span className="eyebrow">Match Broadcast Console</span>
          <h1 id="predictor-heading">First-Innings Score Predictor</h1>
          <p className="muted">
            Enter the 12 match-state fields at the end of any completed over (1–19).
          </p>
        </div>

        <button type="button" className="btn-secondary btn-reset" onClick={handleReset}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Reset Match</span>
        </button>
      </div>

      <MatchScoreboard form={form} />

      <div className="predictor-layout">
        <form className="panel-surface form-card" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-group">
            <legend>A. Fixture &amp; Venue</legend>
            <div className="field-grid">
              <div className="field">
                <label htmlFor="batting_team">
                  <span
                    className="label-dot"
                    style={{ backgroundColor: batIdentity.color }}
                    aria-hidden="true"
                  />
                  Batting Team
                </label>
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
                <label htmlFor="bowling_team">
                  <span
                    className="label-dot"
                    style={{ backgroundColor: bowlIdentity.color }}
                    aria-hidden="true"
                  />
                  Bowling Team
                </label>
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
            <legend>B. Match Situation</legend>
            <div className="field-grid three-col">
              <div className="field">
                <label htmlFor="overs_completed">Overs Completed (1–19)</label>
                <input
                  id="overs_completed"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={19}
                  value={numDrafts.overs_completed}
                  onChange={(e) => updateNumericField("overs_completed", e.target.value)}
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
                  inputMode="numeric"
                  min={0}
                  value={numDrafts.current_score}
                  onChange={(e) => updateNumericField("current_score", e.target.value)}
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
                  inputMode="numeric"
                  min={0}
                  max={9}
                  value={numDrafts.wickets_lost}
                  onChange={(e) => updateNumericField("wickets_lost", e.target.value)}
                />
                {errors.wickets_lost && <span className="field-error">{errors.wickets_lost}</span>}
              </div>
            </div>
          </fieldset>

          <fieldset className="form-group">
            <legend>C. Active Batters</legend>
            <div className="player-filter-group">
              <div className="player-search-bar">
                <Search size={14} className="search-bar-icon" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Filter batter dropdown options"
                  placeholder="Filter Batter A & B dropdowns (e.g. Dhoni or Dhoni, Gill)..."
                  value={playerSearch}
                  onChange={(e) => setPlayerSearch(e.target.value)}
                />
                {playerSearch && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    aria-label="Clear batter filter"
                    onClick={() => setPlayerSearch("")}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              {playerSearch.trim() && (
                <p className="filter-status-note">
                  {matchedPlayerCount > 0
                    ? `Matched ${matchedPlayerCount} batter(s) — select from Batter A / Batter B below.`
                    : `No exact match for "${playerSearch.trim()}" — showing all ${options.players.length} batters.`}
                </p>
              )}
            </div>

            <div className="batter-block">
              <div className="field-grid three-col">
                <div className="field">
                  <label htmlFor="batter_a">Batter A</label>
                  <select
                    id="batter_a"
                    value={form.batter_a}
                    onChange={(e) => updateField("batter_a", e.target.value)}
                  >
                    <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
                    {filteredPlayers.map((p) => (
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
                    inputMode="numeric"
                    min={0}
                    value={numDrafts.runs_a}
                    onChange={(e) => updateNumericField("runs_a", e.target.value)}
                  />
                  {errors.runs_a && <span className="field-error">{errors.runs_a}</span>}
                </div>

                <div className="field">
                  <label htmlFor="balls_a">Batter A Balls</label>
                  <input
                    id="balls_a"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={maxBatterBalls}
                    value={numDrafts.balls_a}
                    onChange={(e) => updateNumericField("balls_a", e.target.value)}
                  />
                  {errors.balls_a && <span className="field-error">{errors.balls_a}</span>}
                </div>
              </div>
              <div className="batter-sr-meta tabular-nums">
                <span>Read-only Strike Rate:</span>
                <strong>{formatStrikeRate(form.runs_a, form.balls_a)}</strong>
              </div>
            </div>

            <div className="batter-block">
              <div className="field-grid three-col">
                <div className="field">
                  <label htmlFor="batter_b">Batter B</label>
                  <select
                    id="batter_b"
                    value={form.batter_b}
                    onChange={(e) => updateField("batter_b", e.target.value)}
                  >
                    <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
                    {filteredPlayers.map((p) => (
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
                    inputMode="numeric"
                    min={0}
                    value={numDrafts.runs_b}
                    onChange={(e) => updateNumericField("runs_b", e.target.value)}
                  />
                  {errors.runs_b && <span className="field-error">{errors.runs_b}</span>}
                </div>

                <div className="field">
                  <label htmlFor="balls_b">Batter B Balls</label>
                  <input
                    id="balls_b"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={maxBatterBalls}
                    value={numDrafts.balls_b}
                    onChange={(e) => updateNumericField("balls_b", e.target.value)}
                  />
                  {errors.balls_b && <span className="field-error">{errors.balls_b}</span>}
                </div>
              </div>
              <div className="batter-sr-meta tabular-nums">
                <span>Read-only Strike Rate:</span>
                <strong>{formatStrikeRate(form.runs_b, form.balls_b)}</strong>
              </div>
            </div>
          </fieldset>

          <div className="form-actions">
            <button type="submit" className="btn-primary btn-predict-submit" disabled={loading}>
              <Zap size={16} aria-hidden="true" />
              <span>{loading ? "Predicting..." : "Predict Final Score"}</span>
            </button>
          </div>
        </form>

        <div className="results-column">
          {errorMessages.length > 0 && (
            <div className="alert alert-error" role="alert">
              Fix the highlighted match input error(s) before predicting ({errorMessages.length}).
            </div>
          )}

          {apiError && (
            <div className="alert alert-error" role="alert">
              {apiError}
            </div>
          )}

          <PredictionResult result={result} loading={loading} isStale={isStale} />

          <div className="panel-surface progression-panel">
            <div className="panel-heading-row">
              <div>
                <h2>In-Match Forecast Progression</h2>
                <p className="muted">
                  Plots only overs recorded during this match session. Reset Match clears the chart.
                </p>
              </div>
            </div>
            <ProgressionChart points={timeline} />
          </div>
        </div>
      </div>
    </section>
  );
}
