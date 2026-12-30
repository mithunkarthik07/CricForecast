import { Suspense, lazy, useState } from "react";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { AnalyticsTabId } from "../App";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { ImageAccordion } from "../components/ImageAccordion";
import { StaticCricketBallSvg } from "../components/StaticCricketBallSvg";
import { TeamBadge } from "../components/TeamBadge";
import { HELD_OUT_2026_RESULTS } from "../data/mockData";
import { PredictorTransferState } from "./PredictorPage";
import { PageId } from "../types";

const CricketBall3D = lazy(() => import("../components/CricketBall3D"));
const ParticleTransition = lazy(() => import("../components/ParticleTransition"));

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  onOpenPredictorDemo?: (preset: PredictorTransferState) => void;
  onOpenAnalyticsTab?: (tab: AnalyticsTabId) => void;
}

const FORECAST_FACTORS = [
  {
    num: "01",
    title: "Wickets in hand",
    body: "Teams with 7–9 wickets left after over 15 regularly accelerate well past their current run rate. Losing early wickets caps how aggressively batters can swing late.",
    tag: "Direct input",
  },
  {
    num: "02",
    title: "Batters at the crease",
    body: "Runs scored and balls faced distinguish settled finishers from incoming batters, blended with historical Cricsheet scoring rates whenever records exist.",
    tag: "Direct input",
  },
  {
    num: "03",
    title: "Remaining batting depth",
    body: "Historical priors capture how each franchise scores from comparable overs and wicket counts, reflecting depth beyond the current batting pair.",
    tag: "Historical context",
  },
  {
    num: "04",
    title: "Opposition bowling strength",
    body: "The model incorporates pre-match opposition bowling containment tendencies derived from earlier seasons without leaking future match results.",
    tag: "Historical context",
  },
  {
    num: "05",
    title: "Venue characteristics",
    body: "High-scoring grounds such as Bengaluru and Kolkata behave differently from slower surfaces in Chennai and Lucknow when projecting remaining overs.",
    tag: "Direct input + prior",
  },
  {
    num: "06",
    title: "Remaining overs",
    body: "Predictions are anchored to completed overs 1–19: early overs lean more heavily on historical pace while late overs narrow around the live crease state.",
    tag: "Direct input",
  },
];

export function HomePage({
  onNavigate,
  onOpenPredictorDemo,
  onOpenAnalyticsTab,
}: HomePageProps) {
  const [openFactorIdx, setOpenFactorIdx] = useState(0);

  const handleGo = (page: PageId) => {
    onNavigate(page);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
  };

  const openDemoMatch = () => {
    const demoPreset: PredictorTransferState = {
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
    if (onOpenPredictorDemo) {
      onOpenPredictorDemo(demoPreset);
    } else {
      handleGo("predictor");
    }
  };

  return (
    <div className="home-root" aria-labelledby="home-heading">
      {/* A. CINEMATIC BLACK HERO (~68-74vh desktop so scoreboard below stays visible) */}
      <section className="hero-dark">
        <svg
          viewBox="0 0 1440 680"
          preserveAspectRatio="xMidYMid slice"
          className="hero-orange-trails"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="hybTrailA" x1="0%" y1="90%" x2="100%" y2="10%">
              <stop offset="0%" stopColor="#FF6500" stopOpacity="0" />
              <stop offset="30%" stopColor="#FF6500" stopOpacity="0.62" />
              <stop offset="72%" stopColor="#FF8533" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FF6500" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="hybTrailB" x1="10%" y1="85%" x2="95%" y2="20%">
              <stop offset="0%" stopColor="#FF6500" stopOpacity="0" />
              <stop offset="44%" stopColor="#FF6500" stopOpacity="0.28" />
              <stop offset="78%" stopColor="#FF8533" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FF6500" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-60 615 C 340 570, 770 535, 1130 420 C 1335 350, 1410 230, 1270 95"
            fill="none"
            stroke="url(#hybTrailA)"
            strokeWidth="2.3"
          />
          <path
            d="M-30 632 C 365 588, 795 552, 1165 435 C 1360 366, 1435 245, 1295 112"
            fill="none"
            stroke="url(#hybTrailB)"
            strokeWidth="1.4"
          />
          <path
            d="M120 652 C 500 605, 865 568, 1210 452 C 1385 388, 1448 272, 1312 138"
            fill="none"
            stroke="url(#hybTrailA)"
            strokeWidth="1.1"
          />
          <path
            d="M840 135 C 1075 95, 1285 130, 1380 245 C 1435 315, 1385 400, 1265 435"
            fill="none"
            stroke="url(#hybTrailB)"
            strokeWidth="1.5"
          />
        </svg>

        <div className="container hero-grid">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1
              id="home-heading"
              className="hero-title"
              aria-label="Every over. A smarter prediction."
            >
              Every over<span className="text-orange" aria-hidden="true">.</span>
              <br />
              A smarter prediction<span className="text-orange" aria-hidden="true">.</span>
            </h1>
            <p className="hero-subtitle">
              Forecast the IPL first-innings total as the match unfolds.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn-orange"
                onClick={() => handleGo("predictor")}
              >
                <span>Start Prediction</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-hero-link"
                onClick={() => handleGo("analytics")}
              >
                Explore Analytics
              </button>
            </div>
          </motion.div>

          <div className="hero-ball-col">
            <Suspense fallback={<StaticCricketBallSvg />}>
              <CricketBall3D />
            </Suspense>
          </div>
        </div>
      </section>

      {/* B. FULL-WIDTH WHITE DEMO SCOREBOARD STRIP */}
      <section className="demo-scoreboard-band" aria-label="Demo forecast scoreboard (illustrative)">
        <div className="container demo-scoreboard-grid">
          <div className="demo-sb-cell">
            <span className="demo-sb-label">Demo Match (Illustrative)</span>
            <div className="demo-sb-teams">
              <TeamBadge team="Royal Challengers Bengaluru" size="md" />
              <span className="demo-sb-vs">vs</span>
              <TeamBadge team="Chennai Super Kings" size="md" />
            </div>
          </div>

          <div className="demo-sb-cell">
            <span className="demo-sb-label">15 Overs</span>
            <strong className="demo-sb-num tabular-nums">150/3</strong>
          </div>

          <div className="demo-sb-cell">
            <span className="demo-sb-label">Run-rate Projection</span>
            <strong className="demo-sb-num tabular-nums">200</strong>
          </div>

          <div className="demo-sb-cell">
            <span className="demo-sb-label">CricForecast</span>
            <strong className="demo-sb-num text-orange tabular-nums">
              <AnimatedCounter value={212} durationMs={480} />
            </strong>
          </div>

          <div className="demo-sb-action">
            <button type="button" className="btn-dark-inline" onClick={openDemoMatch}>
              <span>Open in Predictor</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* C. EDITORIAL TWO-COLUMN: WHAT CHANGES THE FORECAST? */}
      <section className="home-band band-offwhite" aria-labelledby="factors-heading">
        <div className="container factors-split">
          <div className="factors-intro">
            <span className="kicker-orange">Match intelligence</span>
            <h2 id="factors-heading">What changes the forecast?</h2>
            <p className="text-muted-dark">
              Run-rate multiplication assumes every over looks the same. CricForecast weighs six
              match and historical factors together before projecting the final score.
            </p>
          </div>

          <div className="factors-accordion">
            {FORECAST_FACTORS.map((item, idx) => {
              const isOpen = openFactorIdx === idx;
              return (
                <div key={item.num} className={`factor-row ${isOpen ? "is-open" : ""}`}>
                  <button
                    type="button"
                    className="factor-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFactorIdx(isOpen ? -1 : idx)}
                  >
                    <span className="factor-num tabular-nums">{item.num}.</span>
                    <span className="factor-title">{item.title}</span>
                    <Plus size={18} className="factor-plus" aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="factor-body">
                      <p>{item.body}</p>
                      <span className="factor-scope-note">{item.tag}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. HOW IT WORKS (3-STAGE SCROLL ANIMATION) */}
      <Suspense fallback={null}>
        <ParticleTransition />
      </Suspense>

      {/* E. DARK PROJECT STATISTICS STRIP */}
      <section className="stats-dark-band" aria-labelledby="stats-heading">
        <div className="container">
          <div className="stats-dark-head">
            <span className="kicker-orange">Verified metrics</span>
            <h2 id="stats-heading">Trained and evaluated on real IPL innings</h2>
          </div>

          <div className="stats-dark-grid tabular-nums">
            <div className="stats-dark-cell">
              <span className="stats-dark-label">Historical matches</span>
              <strong className="stats-dark-val">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.archiveMatches} />
              </strong>
              <span className="stats-dark-note">2008–2026 Cricsheet archive</span>
            </div>
            <div className="stats-dark-cell">
              <span className="stats-dark-label">Training matches</span>
              <strong className="stats-dark-val">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.refitMatches} />
              </strong>
              <span className="stats-dark-note">Production refit dataset</span>
            </div>
            <div className="stats-dark-cell">
              <span className="stats-dark-label">Validation MAE</span>
              <strong className="stats-dark-val">
                <AnimatedCounter value={16.0} decimals={2} suffix=" runs" />
              </strong>
              <span className="stats-dark-note">2024 &amp; 2025 folds</span>
            </div>
            <div className="stats-dark-cell">
              <span className="stats-dark-label">2026 evaluation MAE</span>
              <strong className="stats-dark-val text-orange">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.mlModel.mae} decimals={2} suffix=" runs" />
              </strong>
              <span className="stats-dark-note">{HELD_OUT_2026_RESULTS.testMatches} matches</span>
            </div>
            <div className="stats-dark-cell">
              <span className="stats-dark-label">Lower error vs run rate</span>
              <strong className="stats-dark-val">
                <AnimatedCounter value={HELD_OUT_2026_RESULTS.maeImprovement} decimals={2} suffix=" runs" />
              </strong>
              <span className="stats-dark-note">vs {HELD_OUT_2026_RESULTS.baseline.mae} baseline</span>
            </div>
          </div>
        </div>
      </section>

      {/* F. EXPLORE ANALYTICS IMAGE ACCORDION */}
      <ImageAccordion onNavigate={handleGo} onOpenAnalyticsTab={onOpenAnalyticsTab} />
    </div>
  );
}
