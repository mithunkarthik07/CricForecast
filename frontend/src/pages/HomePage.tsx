import { Suspense, lazy } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { SeamDivider } from "../components/CricketMotifs";
import { ImageAccordion } from "../components/ImageAccordion";
import { StaticCricketBallSvg } from "../components/StaticCricketBallSvg";
import { HELD_OUT_2026_RESULTS, VERIFIED_MATCH_REPLAY_1527691 } from "../data/mockData";
import { PageId } from "../types";

const CricketBall3D = lazy(() => import("../components/CricketBall3D"));
const ParticleTransition = lazy(() => import("../components/ParticleTransition"));

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Enter Match Details",
    body: "Set the batting side, bowling attack, venue, score, wickets, overs completed, and the two batters at the crease.",
  },
  {
    num: "02",
    title: "Analyse Historical Data",
    body: "Prior IPL innings weight how teams accelerate from similar positions, how grounds play, and how settled batters score.",
  },
  {
    num: "03",
    title: "Generate Prediction",
    body: "The model estimates how many runs the batting side will add over the remaining balls and projects the final total.",
  },
  {
    num: "04",
    title: "Track Prediction Progression",
    body: "Log predictions after consecutive overs to see how each wicket or surge shifts the forecast compared with run rate.",
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const baseUrl = import.meta.env.BASE_URL || "/";
  const replay = VERIFIED_MATCH_REPLAY_1527691;
  const ov12 = replay.points.find((p) => p.over === 12) ?? replay.points[3];

  const handleGo = (page: PageId) => {
    onNavigate(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <div className="home-root" aria-labelledby="home-heading">
      {/* SECTION 1: FULL-SCREEN CINEMATIC HERO */}
      <section className="hero-viewport">
        <div
          className="hero-stadium-bg"
          aria-hidden="true"
          style={{ backgroundImage: `url(${baseUrl}images/stadium-hero.webp)` }}
        />
        <div className="hero-vignette" aria-hidden="true" />

        <div className="container hero-grid">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="hero-kicker">IPL Score Prediction</span>
            <h1 id="home-heading" className="hero-title">
              Every over.
              <br />
              A smarter <span className="text-lime">prediction.</span>
            </h1>
            <p className="hero-subtitle">
              Get a first-innings forecast that considers the match situation, batting strength and
              historical scoring patterns.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleGo("predictor")}
              >
                <span>Start Prediction</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleGo("analytics")}
              >
                Explore Analytics
              </button>
            </div>

            <div className="hero-proof-strip tabular-nums">
              <div>
                <span className="proof-label">Average Prediction Error</span>
                <strong className="proof-val text-lime">
                  {HELD_OUT_2026_RESULTS.mlModel.mae} runs
                </strong>
              </div>
              <div className="proof-divider" aria-hidden="true" />
              <div>
                <span className="proof-label">Error Reduction vs Run-Rate</span>
                <strong className="proof-val">
                  {HELD_OUT_2026_RESULTS.maeImprovement} runs closer
                </strong>
              </div>
              <div className="proof-divider" aria-hidden="true" />
              <div>
                <span className="proof-label">Historical Matches</span>
                <strong className="proof-val">
                  {HELD_OUT_2026_RESULTS.archiveMatches.toLocaleString()} IPL matches
                </strong>
              </div>
            </div>
          </motion.div>

          <div className="hero-visual">
            <Suspense fallback={<StaticCricketBallSvg />}>
              <CricketBall3D />
            </Suspense>
          </div>
        </div>

        <a className="scroll-cue" href="#how-it-works" aria-label="Scroll down to explore">
          <span>Scroll to explore</span>
          <ChevronDown size={16} aria-hidden="true" />
        </a>
      </section>

      {/* SECTION 2: SCROLL-DRIVEN PARTICLE DISINTEGRATION */}
      <Suspense fallback={null}>
        <ParticleTransition />
      </Suspense>

      {/* SECTION 3: HOW CRICFORECAST WORKS */}
      <SeamDivider />
      <section id="how-it-works" className="home-section alt-surface" aria-labelledby="how-heading">
        <div className="container">
          <div className="section-intro">
            <span className="editorial-kicker">Inside the Innings</span>
            <h2 id="how-heading">Four steps from crease state to final-score forecast</h2>
            <p className="muted">
              Each prediction uses only prior historical matches so every evaluation mirrors real
              match-day conditions.
            </p>
          </div>

          <div className="workflow-ledger">
            {WORKFLOW_STEPS.map((step) => (
              <article key={step.num} className="workflow-ledger-item">
                <span className="workflow-ledger-num tabular-nums">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: VERIFIED PREDICTION COMPARISON */}
      <SeamDivider />
      <section className="home-section" aria-labelledby="comparison-heading">
        <div className="container comparison-split">
          <div className="comparison-narrative">
            <span className="editorial-kicker">2026 Match Study</span>
            <h2 id="comparison-heading">Why run rate alone misreads IPL innings</h2>
            <p className="muted">
              In IPL 2026 Match #{replay.matchId} ({replay.battingTeam} vs {replay.bowlingTeam} at{" "}
              {replay.venue}, {replay.date}), {replay.battingTeam} were <strong>{ov12.score}</strong>{" "}
              after 12 overs before finishing on <strong>{replay.actualFinalScore}</strong>. Simply
              multiplying current run rate by 20 missed the late surge with nine wickets in hand.
            </p>

            <div className="replay-kpi-strip">
              <div className="replay-kpi-col">
                <span className="replay-stat-label">Actual Final Score</span>
                <strong className="replay-stat-value text-teal tabular-nums">
                  <AnimatedCounter value={replay.actualFinalScore} />
                </strong>
              </div>
              <div className="replay-kpi-col">
                <span className="replay-stat-label">ML Forecast at Ov 12</span>
                <strong className="replay-stat-value text-lime tabular-nums">
                  <AnimatedCounter value={ov12.ml} decimals={1} />
                </strong>
              </div>
              <div className="replay-kpi-col">
                <span className="replay-stat-label">CRR × 20 at Ov 12</span>
                <strong className="replay-stat-value text-lavender tabular-nums">
                  <AnimatedCounter value={ov12.baseline} decimals={1} />
                </strong>
              </div>
            </div>

            <p className="chart-caption">
              Verified 2026 evaluation replay: Match average error{" "}
              <strong className="tabular-nums">{replay.mlMae.toFixed(2)} runs</strong> vs Run-Rate
              projection <strong className="tabular-nums">{replay.baselineMae.toFixed(2)} runs</strong>.
            </p>
          </div>

          <div className="comparison-visual-panel">
            <div className="panel-top-bar">
              <span>{replay.battingTeam} vs {replay.bowlingTeam}</span>
              <span className="badge-soft tabular-nums">Actual: {replay.actualFinalScore}</span>
            </div>
            <svg
              viewBox="0 0 560 250"
              className="replay-svg"
              role="img"
              aria-label="Verified 2026 match over-by-over forecast comparison"
            >
              {[170, 190, 210, 230].map((v) => {
                const y = 210 - ((v - 165) / 65) * 175;
                return (
                  <g key={v}>
                    <line x1={44} y1={y} x2={540} y2={y} className="chart-grid" />
                    <text x={36} y={y + 4} textAnchor="end" className="chart-axis-text">
                      {v}
                    </text>
                  </g>
                );
              })}
              <line
                x1={44}
                y1={210 - ((replay.actualFinalScore - 165) / 65) * 175}
                x2={540}
                y2={210 - ((replay.actualFinalScore - 165) / 65) * 175}
                stroke="#34D399"
                strokeWidth="1.8"
                strokeDasharray="6 4"
              />
              <path
                d={replay.points
                  .map((pt, i) => {
                    const x = 44 + ((pt.over - 3) / 16) * 496;
                    const y = 210 - ((pt.baseline - 165) / 65) * 175;
                    return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#A78BFA"
                strokeWidth="2.2"
                strokeDasharray="6 5"
              />
              <path
                d={replay.points
                  .map((pt, i) => {
                    const x = 44 + ((pt.over - 3) / 16) * 496;
                    const y = 210 - ((pt.ml - 165) / 65) * 175;
                    return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#C5FF35"
                strokeWidth="3"
              />
              {replay.points.map((pt) => {
                const x = 44 + ((pt.over - 3) / 16) * 496;
                const yMl = 210 - ((pt.ml - 165) / 65) * 175;
                const yBase = 210 - ((pt.baseline - 165) / 65) * 175;
                return (
                  <g key={pt.over}>
                    <circle cx={x} cy={yBase} r="4" fill="#A78BFA" />
                    <circle cx={x} cy={yMl} r="5" fill="#C5FF35" stroke="#080D16" strokeWidth="1.5" />
                    <text x={x} y={236} textAnchor="middle" className="chart-axis-text">
                      Ov {pt.over}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="replay-legend">
              <span className="legend-chip"><span className="dot-lime" /> ML Forecast</span>
              <span className="legend-chip"><span className="dot-lavender" /> CRR × 20</span>
              <span className="legend-chip"><span className="dot-teal" /> Actual (212)</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: PLATFORM STATISTICS */}
      <SeamDivider />
      <section className="home-section alt-surface" aria-labelledby="stats-heading">
        <div className="container">
          <div className="section-intro">
            <span className="editorial-kicker">CricForecast in Numbers</span>
            <h2 id="stats-heading">Built on four IPL seasons, tested strictly out-of-sample</h2>
          </div>

          <div className="stats-ledger">
            <div className="stats-ledger-item">
              <span className="stat-label">Historical Matches Available</span>
              <strong className="stat-number">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.archiveMatches} />
              </strong>
              <span className="stat-note">IPL matches (2008–2026) for player &amp; venue context</span>
            </div>

            <div className="stats-ledger-item">
              <span className="stat-label">Production Training Matches</span>
              <strong className="stat-number">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.refitMatches} />
              </strong>
              <span className="stat-note">
                Eligible innings across {HELD_OUT_2026_RESULTS.refitRows.toLocaleString()} over snapshots
              </span>
            </div>

            <div className="stats-ledger-item">
              <span className="stat-label">Seasons Covered</span>
              <strong className="stat-number tabular-nums">2023–2026</strong>
              <span className="stat-note">73 (2023), 70 (2024), 72 (2025), 71 (2026)</span>
            </div>

            <div className="stats-ledger-item">
              <span className="stat-label">Validation MAE</span>
              <strong className="stat-number text-teal">
                <AnimatedCounter value={16.0} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">Chronological 2024 &amp; 2025 validation folds</span>
            </div>

            <div className="stats-ledger-item">
              <span className="stat-label">2026 Evaluation MAE</span>
              <strong className="stat-number text-lime">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.mlModel.mae} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">Across {HELD_OUT_2026_RESULTS.testMatches} out-of-sample 2026 matches</span>
            </div>

            <div className="stats-ledger-item">
              <span className="stat-label">Improvement vs Run-Rate</span>
              <strong className="stat-number text-positive">
                +<AnimatedCounter value={HELD_OUT_2026_RESULTS.maeImprovement} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">Lower average error than {HELD_OUT_2026_RESULTS.baseline.mae} baseline</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: CRICKET IMAGE ACCORDION */}
      <ImageAccordion onNavigate={handleGo} />

      {/* SECTION 7: FINAL CALL TO ACTION */}
      <section className="cta-reveal-section" aria-labelledby="final-cta-heading">
        <div
          className="cta-stadium-bg"
          aria-hidden="true"
          style={{ backgroundImage: `url(${baseUrl}images/accordion-venue.webp)` }}
        />
        <div className="cta-scrim" aria-hidden="true" />
        <div className="container cta-reveal-inner">
          <span className="editorial-kicker">First-Innings Forecasting</span>
          <h2 id="final-cta-heading">Ready to predict the next innings?</h2>
          <p className="muted">
            Enter a match situation after any completed over and compare the ML projection against the
            traditional run-rate calculation.
          </p>
          <div className="hero-actions center">
            <button type="button" className="btn-primary" onClick={() => handleGo("predictor")}>
              <span>Start Prediction</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <button type="button" className="btn-secondary" onClick={() => handleGo("performance")}>
              View Model Performance
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
