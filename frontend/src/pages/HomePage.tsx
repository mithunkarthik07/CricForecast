import { PageId } from "../types";
import { HELD_OUT_2026_RESULTS } from "../data/mockData";

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <section className="page-section" aria-labelledby="home-heading">
      <div className="hero-card">
        <p className="eyebrow">IPL First-Innings Score Forecasting</p>
        <h1 id="home-heading">Context-aware score projections after every completed over</h1>
        <p className="hero-subtitle">
          CricForecast predicts the final IPL first-innings total after any completed over (1–19)
          while the innings is in progress, comparing an XGBoost model trained on 2023–2025 IPL
          matches against the traditional current run-rate projection.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate("predictor")}
          >
            Open Live Predictor
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate("performance")}
          >
            View 2026 Test Results
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <article className="kpi-card">
          <span className="kpi-label">Held-Out 2026 Test MAE</span>
          <strong className="kpi-value">{HELD_OUT_2026_RESULTS.mlModel.mae} runs</strong>
          <span className="kpi-note">
            vs {HELD_OUT_2026_RESULTS.baseline.mae} runs for Run-Rate Baseline
          </span>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Over 15 Test MAE</span>
          <strong className="kpi-value">{HELD_OUT_2026_RESULTS.mlModel.o15Mae} runs</strong>
          <span className="kpi-note">Across {HELD_OUT_2026_RESULTS.testMatches} IPL 2026 matches</span>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Example · 150/3 after 15 ov</span>
          <strong className="kpi-value">200 CRR baseline</strong>
          <span className="kpi-note">ML adjusts for wickets in hand &amp; death acceleration</span>
        </article>
      </div>
    </section>
  );
}
