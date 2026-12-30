import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatedCounter } from "./AnimatedCounter";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { PredictionResponse } from "../types";

interface PredictionResultProps {
  result: PredictionResponse | null;
  loading: boolean;
  isStale: boolean;
  liveRunRateProjection: number | null;
}

export function PredictionResult({
  result,
  loading,
  isStale,
  liveRunRateProjection,
}: PredictionResultProps) {
  if (loading) {
    return (
      <div className="prediction-shell-clean" role="status">
        <LoadingSkeleton lines={4} height={22} label="Calculating first-innings projection..." />
        <p className="muted center-text">Calculating first-innings projection...</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="prediction-prestate" data-testid="prediction-empty">
        <div className="prestate-top">
          <div>
            <span className="editorial-kicker">First-Innings Forecast</span>
            <p className="prestate-headline">Ready to compute predicted final score</p>
          </div>
          {liveRunRateProjection !== null && (
            <div className="prestate-rr-live tabular-nums">
              <span className="submetric-label">Traditional Projection (CRR × 20)</span>
              <strong className="submetric-val text-lavender">
                {Math.round(liveRunRateProjection)}
              </strong>
            </div>
          )}
        </div>
        <p className="muted prestate-note">
          Click <strong>Predict Final Score</strong> to run the model and compare expected
          remaining runs against the run-rate pace.
        </p>
      </div>
    );
  }

  const diff = result.predicted_final_score - result.run_rate_projection;
  const isPositive = diff >= 0;

  return (
    <div
      className={`results-card-clean ${isStale ? "results-stale" : ""}`}
      data-testid="prediction-results"
      aria-live="polite"
    >
      <div className="results-header">
        <div>
          <span className="editorial-kicker">Predicted Final Score</span>
          <strong className="hero-predicted-number tabular-nums" data-testid="predicted-total">
            <AnimatedCounter value={Math.round(result.predicted_final_score)} durationMs={450} />
          </strong>
        </div>

        <span className="model-source-note tabular-nums">
          {result.source === "api" ? "Live API" : "Offline Preview"} · {result.model_version}
        </span>
      </div>

      {isStale && (
        <div className="stale-banner" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>
            Match inputs modified — click <strong>Predict Final Score</strong> to update this forecast.
          </span>
        </div>
      )}

      <div className="prediction-substrip tabular-nums">
        <div className="submetric-cell">
          <span className="submetric-label">Predicted Remaining Runs</span>
          <strong className="submetric-val text-teal" data-testid="predicted-remaining">
            +{Math.round(result.predicted_remaining_runs)}
          </strong>
        </div>

        <div className="submetric-cell">
          <span className="submetric-label">Traditional Projection (CRR × 20)</span>
          <strong className="submetric-val text-lavender" data-testid="run-rate-projection">
            {Math.round(result.run_rate_projection)}
          </strong>
        </div>

        <div className="submetric-cell">
          <span className="submetric-label">Difference vs Projection</span>
          <strong
            className={`submetric-val ${isPositive ? "text-positive" : "text-negative"}`}
            data-testid="projection-diff"
          >
            {isPositive ? (
              <TrendingUp size={15} aria-hidden="true" />
            ) : (
              <TrendingDown size={15} aria-hidden="true" />
            )}
            <span>{isPositive ? `+${diff.toFixed(1)} runs` : `${diff.toFixed(1)} runs`}</span>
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
  );
}
