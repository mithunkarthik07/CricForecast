import { AlertTriangle, MapPin, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatedCounter } from "./AnimatedCounter";
import { TeamBadge } from "./TeamBadge";
import { formatShortVenue } from "../data/teams";
import { PredictionRequest, PredictionResponse } from "../types";

interface MatchScoreboardProps {
  form: PredictionRequest;
  result: PredictionResponse | null;
  loading: boolean;
  isStale: boolean;
}

export function MatchScoreboard({ form, result, loading, isStale }: MatchScoreboardProps) {
  const overs = Math.max(1, Math.min(19, Number(form.overs_completed) || 1));
  const score = Math.max(0, Number(form.current_score) || 0);
  const wickets = Math.max(0, Math.min(9, Number(form.wickets_lost) || 0));
  const crr = score / overs;
  const ballsLeft = Math.max(0, (20 - overs) * 6);
  const wicketsInHand = Math.max(0, 10 - wickets);
  const liveRr = (score / overs) * 20;
  const baseUrl = import.meta.env.BASE_URL || "/";

  const diff = result ? result.predicted_final_score - result.run_rate_projection : null;
  const isPositive = diff !== null && diff >= 0;

  return (
    <section className="stadium-scoreboard" role="region" aria-label="Stadium match scoreboard">
      <div
        className="stadium-sb-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${baseUrl}images/predictor-stadium.webp)` }}
      />
      <div className="stadium-sb-scrim" aria-hidden="true" />

      <div className="container stadium-sb-grid">
        {/* Left side: Live Manual Match Scoreboard */}
        <div className="stadium-sb-left">
          <div className="stadium-sb-topline">
            <span className="sb-manual-label">Manual Match</span>
            <span className="sb-venue-line">
              <MapPin size={13} aria-hidden="true" />
              <span>{formatShortVenue(form.venue)}</span>
            </span>
          </div>

          <div className="sb-matchup-row">
            <div className="sb-team-chip">
              <TeamBadge team={form.batting_team} size="md" onDark />
              <span className="sb-team-text">{form.batting_team}</span>
            </div>
            <span className="sb-vs">vs</span>
            <div className="sb-team-chip">
              <TeamBadge team={form.bowling_team} size="md" onDark />
              <span className="sb-team-text">{form.bowling_team}</span>
            </div>
          </div>

          <div className="sb-score-line tabular-nums">
            <strong className="sb-big-score">
              {score}/{wickets}
            </strong>
            <span className="sb-overs-tag">({overs}.0 / 20 ov)</span>
          </div>

          <div className="sb-meta-strip tabular-nums">
            <div>
              <span>CRR</span>
              <strong>{crr.toFixed(2)}</strong>
            </div>
            <div>
              <span>Balls Left</span>
              <strong>{ballsLeft}</strong>
            </div>
            <div>
              <span>Wkts Left</span>
              <strong>{wicketsInHand}</strong>
            </div>
          </div>
        </div>

        {/* Center stays visually unobstructed so the pitch & grass shine */}
        <div className="stadium-sb-center" aria-hidden="true" />

        {/* Right side: Prediction Outcome */}
        <div className="stadium-sb-right" aria-live="polite">
          {loading ? (
            <div className="sb-pred-loading" role="status">
              <span className="sb-pred-kicker">Calculating forecast...</span>
              <strong className="sb-pred-placeholder">...</strong>
            </div>
          ) : !result ? (
            <div className="sb-pred-empty" data-testid="prediction-empty">
              <span className="sb-pred-kicker">Predicted Final Score</span>
              <strong className="sb-pred-placeholder tabular-nums">—</strong>
              <span className="sb-pred-rr tabular-nums">
                Run-rate projection: <strong>{Math.round(liveRr)}</strong>
              </span>
            </div>
          ) : (
            <div
              className={`sb-pred-active ${isStale ? "is-stale" : ""}`}
              data-testid="prediction-results"
            >
              <span className="sb-pred-kicker">Predicted Final Score</span>
              <strong className="sb-pred-total tabular-nums" data-testid="predicted-total">
                <AnimatedCounter
                  value={Math.round(result.predicted_final_score)}
                  durationMs={420}
                />
              </strong>
              <div className="sb-pred-subrow tabular-nums">
                <span>
                  RR Proj.{" "}
                  <strong data-testid="run-rate-projection">
                    {Math.round(result.run_rate_projection)}
                  </strong>
                </span>
                {diff !== null && (
                  <span
                    className={isPositive ? "sb-diff-pos" : "sb-diff-neg"}
                    data-testid="projection-diff"
                  >
                    {isPositive ? (
                      <TrendingUp size={13} aria-hidden="true" />
                    ) : (
                      <TrendingDown size={13} aria-hidden="true" />
                    )}
                    {isPositive ? `+${diff.toFixed(1)}` : diff.toFixed(1)} runs
                  </span>
                )}
              </div>
              {isStale && (
                <div className="sb-stale-chip" role="status">
                  <AlertTriangle size={12} aria-hidden="true" />
                  <span>Match inputs modified</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
