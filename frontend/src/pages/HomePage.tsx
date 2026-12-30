import { Suspense, lazy } from "react";
import { ArrowUpRight } from "lucide-react";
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

const DEMO_SPARKLINE = [174, 186, 183, 198, 195, 206, 203, 212];

export function HomePage({ onNavigate }: HomePageProps) {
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
      {/* SECTION 1: HERO + CURVED ORANGE MOTION TRAILS + DEMO SCOREBOARD */}
      <section className="hero-viewport">
        {/* Sweeping curved orange speed ribbons behind the 3D ball matching the reference */}
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className="hero-motion-trails"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="trailOrangeStrong" x1="0%" y1="90%" x2="100%" y2="10%">
              <stop offset="0%" stopColor="#FF6500" stopOpacity="0" />
              <stop offset="28%" stopColor="#FF6500" stopOpacity="0.65" />
              <stop offset="68%" stopColor="#FF8533" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#FF6500" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="trailOrangeSoft" x1="10%" y1="85%" x2="95%" y2="20%">
              <stop offset="0%" stopColor="#FF6500" stopOpacity="0" />
              <stop offset="40%" stopColor="#FF6500" stopOpacity="0.28" />
              <stop offset="76%" stopColor="#FF8533" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FF6500" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-60 690 C 320 640, 780 610, 1140 480 C 1340 405, 1425 270, 1280 120"
            fill="none"
            stroke="url(#trailOrangeStrong)"
            strokeWidth="2.4"
          />
          <path
            d="M-40 706 C 360 655, 810 622, 1175 492 C 1360 422, 1445 288, 1300 135"
            fill="none"
            stroke="url(#trailOrangeSoft)"
            strokeWidth="1.5"
          />
          <path
            d="M40 726 C 420 668, 860 628, 1210 502 C 1385 436, 1455 312, 1320 158"
            fill="none"
            stroke="url(#trailOrangeStrong)"
            strokeWidth="1.2"
          />
          <path
            d="M190 742 C 560 682, 920 638, 1245 516 C 1410 450, 1475 335, 1340 190"
            fill="none"
            stroke="url(#trailOrangeSoft)"
            strokeWidth="4.2"
            opacity="0.32"
          />
          <path
            d="M840 165 C 1080 120, 1295 155, 1390 275 C 1455 360, 1395 450, 1265 485"
            fill="none"
            stroke="url(#trailOrangeSoft)"
            strokeWidth="1.6"
          />
        </svg>

        <div className="container hero-grid">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1
              id="home-heading"
              className="hero-title"
              aria-label="Every over. A smarter prediction."
            >
              Every over<span className="text-orange" aria-hidden="true">.</span>
              <br />
              A smarter
              <br />
              prediction<span className="text-orange" aria-hidden="true">.</span>
            </h1>
            <p className="hero-subtitle">
              Forecast the final score as the match unfolds.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleGo("predictor")}
              >
                <span>Start prediction</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-text-link"
                onClick={() => handleGo("analytics")}
              >
                Explore analytics
              </button>
            </div>
          </motion.div>

          <div className="hero-visual">
            <Suspense fallback={<StaticCricketBallSvg />}>
              <CricketBall3D />
            </Suspense>
          </div>
        </div>

        {/* Full-width Demo Broadcast Scoreboard Strip anchored at bottom of hero */}
        <div className="hero-demo-strip-wrap">
          <div className="container hero-demo-strip tabular-nums" role="region" aria-label="Demo forecast scoreboard">
            <div className="demo-strip-cell">
              <span className="demo-strip-label">Demo match</span>
              <strong className="demo-strip-value">RCB vs CSK</strong>
            </div>
            <div className="demo-strip-cell">
              <span className="demo-strip-label">After 15 overs</span>
              <strong className="demo-strip-value">150/3</strong>
            </div>
            <div className="demo-strip-cell">
              <span className="demo-strip-label">Run-rate projection</span>
              <strong className="demo-strip-value">200</strong>
            </div>
            <div className="demo-strip-cell">
              <span className="demo-strip-label">CricForecast</span>
              <strong className="demo-strip-value text-orange">212</strong>
            </div>
            <div className="demo-strip-sparkline" aria-hidden="true">
              <svg viewBox="0 0 180 42" className="demo-spark-svg">
                <path
                  d={DEMO_SPARKLINE.map((v, i) => {
                    const x = 6 + (i / (DEMO_SPARKLINE.length - 1)) * 164;
                    const y = 36 - ((v - 170) / 46) * 28;
                    return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  }).join(" ")}
                  fill="none"
                  stroke="#FF6500"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={6 + 164}
                  cy={36 - ((DEMO_SPARKLINE[DEMO_SPARKLINE.length - 1] - 170) / 46) * 28}
                  r="4"
                  fill="#FF6500"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: HOW IT WORKS (3-STEP SCROLL STORY) */}
      <Suspense fallback={null}>
        <ParticleTransition />
      </Suspense>

      {/* SECTION 3: VERIFIED 2026 MATCH COMPARISON */}
      <SeamDivider />
      <section className="home-section" aria-labelledby="comparison-heading">
        <div className="container comparison-split">
          <div className="comparison-narrative">
            <span className="editorial-kicker">Verified 2026 evaluation replay</span>
            <h2 id="comparison-heading">Why run rate alone misreads IPL innings</h2>
            <p className="muted">
              In IPL 2026 Match #{replay.matchId} ({replay.battingTeam} vs {replay.bowlingTeam} at{" "}
              {replay.venue}, {replay.date}), {replay.battingTeam} were <strong>{ov12.score}</strong>{" "}
              after 12 overs and finished on <strong>{replay.actualFinalScore}</strong>. Simply
              multiplying current run rate by 20 missed the acceleration with nine wickets in hand.
            </p>

            <div className="replay-kpi-strip">
              <div className="replay-kpi-col">
                <span className="replay-stat-label">Actual final score</span>
                <strong className="replay-stat-value tabular-nums">
                  <AnimatedCounter value={replay.actualFinalScore} />
                </strong>
              </div>
              <div className="replay-kpi-col">
                <span className="replay-stat-label">CricForecast at Ov 12</span>
                <strong className="replay-stat-value text-orange tabular-nums">
                  <AnimatedCounter value={ov12.ml} decimals={1} />
                </strong>
              </div>
              <div className="replay-kpi-col">
                <span className="replay-stat-label">Run-rate at Ov 12</span>
                <strong className="replay-stat-value text-muted-val tabular-nums">
                  <AnimatedCounter value={ov12.baseline} decimals={1} />
                </strong>
              </div>
            </div>

            <p className="chart-caption">
              Match average error:{" "}
              <strong className="tabular-nums">{replay.mlMae.toFixed(2)} runs</strong> vs run-rate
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
                stroke="#A3A3A3"
                strokeWidth="1.5"
                strokeDasharray="4 4"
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
                stroke="#FAFAFA"
                strokeOpacity="0.45"
                strokeWidth="2"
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
                stroke="#FF6500"
                strokeWidth="3"
              />
              {replay.points.map((pt) => {
                const x = 44 + ((pt.over - 3) / 16) * 496;
                const yMl = 210 - ((pt.ml - 165) / 65) * 175;
                const yBase = 210 - ((pt.baseline - 165) / 65) * 175;
                return (
                  <g key={pt.over}>
                    <circle cx={x} cy={yBase} r="3.5" fill="#A3A3A3" />
                    <circle cx={x} cy={yMl} r="5" fill="#FF6500" stroke="#080808" strokeWidth="1.5" />
                    <text x={x} y={236} textAnchor="middle" className="chart-axis-text">
                      Ov {pt.over}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="replay-legend">
              <span className="legend-chip"><span className="dot-orange" /> CricForecast ML</span>
              <span className="legend-chip"><span className="dot-muted" /> Run-Rate Projection</span>
              <span className="legend-chip"><span className="dot-sub" /> Actual ({replay.actualFinalScore})</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: PROJECT STATISTICS (CLEAN EDITORIAL STRIP) */}
      <SeamDivider />
      <section className="home-section" aria-labelledby="stats-heading">
        <div className="container">
          <div className="section-intro">
            <span className="editorial-kicker">Project statistics</span>
            <h2 id="stats-heading">Verified dataset scale and out-of-sample accuracy</h2>
          </div>

          <div className="stats-editorial-5">
            <div className="stats-editorial-item">
              <span className="stat-label">Historical IPL matches</span>
              <strong className="stat-number">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.archiveMatches} />
              </strong>
              <span className="stat-note">2008–2026 Cricsheet archive</span>
            </div>

            <div className="stats-editorial-item">
              <span className="stat-label">Eligible training matches</span>
              <strong className="stat-number">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.refitMatches} />
              </strong>
              <span className="stat-note">
                {HELD_OUT_2026_RESULTS.refitRows.toLocaleString()} production snapshots
              </span>
            </div>

            <div className="stats-editorial-item">
              <span className="stat-label">Validation MAE</span>
              <strong className="stat-number">
                <AnimatedCounter value={16.0} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">2024 &amp; 2025 chronological folds</span>
            </div>

            <div className="stats-editorial-item">
              <span className="stat-label">2026 evaluation MAE</span>
              <strong className="stat-number text-orange">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.mlModel.mae} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">{HELD_OUT_2026_RESULTS.testMatches} out-of-sample matches</span>
            </div>

            <div className="stats-editorial-item">
              <span className="stat-label">Lower MAE than baseline</span>
              <strong className="stat-number">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.maeImprovement} decimals={2} suffix=" runs" />
              </strong>
              <span className="stat-note">vs {HELD_OUT_2026_RESULTS.baseline.mae} run-rate MAE</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: ANALYTICS EXPLORER (IMAGE ACCORDION) */}
      <ImageAccordion onNavigate={handleGo} />
    </div>
  );
}
