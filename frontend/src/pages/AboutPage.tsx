import { useState } from "react";
import { ArrowRight, ExternalLink, GitBranch } from "lucide-react";
import { PageId } from "../types";

interface AboutPageProps {
  onNavigate?: (page: PageId) => void;
}

const ARCH_STAGES = [
  {
    title: "Cricsheet IPL Data",
    sub: "1,243 matches (2008–2026)",
    detail:
      "Ball-by-ball first-innings match records are normalized into canonical teams, venues, and completed over snapshots.",
  },
  {
    title: "Historical Context",
    sub: "Time-safe priors",
    detail:
      "Only matches played strictly before a given fixture date inform venue expectations, team scoring depth, and batter history.",
  },
  {
    title: "14 Curated Features",
    sub: "Match state + domain",
    detail:
      "Combines overs completed, score, wickets lost, active batter stats, venue par scoring, and opposition containment tendencies.",
  },
  {
    title: "Ridge + XGBoost",
    sub: "Hybrid regression pipeline",
    detail:
      "A Ridge baseline estimates remaining run rate smoothly while XGBoost adjusts for wickets in hand, crease tempo, and late acceleration.",
  },
  {
    title: "FastAPI Service",
    sub: "12 validated inputs",
    detail:
      "Pydantic schemas validate every request and return predicted remaining runs, final total, and run-rate comparison.",
  },
];

const STACK = [
  "Python 3.11",
  "XGBoost 3.2",
  "scikit-learn",
  "FastAPI & Pydantic",
  "React 19 & TypeScript",
  "Vite",
  "Three.js & GSAP",
  "GitHub Actions CI",
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [selectedStage, setSelectedStage] = useState(0);
  const baseUrl = import.meta.env.BASE_URL || "/";

  return (
    <section className="editorial-page" aria-labelledby="about-heading">
      <div className="container">
        {/* Top Editorial Split */}
        <header className="about-hero-split">
          <div className="about-hero-copy">
            <span className="kicker-orange">About CricForecast</span>
            <h1 id="about-heading">Behind CricForecast.</h1>
            <p className="about-lead">
              At 150/3 after 15 overs, the run rate points to 200. What happens when you factor in
              the batters, the venue and the wickets left?
            </p>
            {onNavigate && (
              <button
                type="button"
                className="btn-orange"
                onClick={() => {
                  onNavigate("predictor");
                  window.scrollTo({ top: 0, behavior: "auto" });
                }}
              >
                <span>Open Predictor</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="about-photo-frame">
            <img
              src={`${baseUrl}images/about-editorial.webp`}
              alt="Cricket bat, gloved hands, and white leather ball on the crease"
              className="about-hero-img"
            />
          </div>
        </header>
      </div>

      {/* Dark Horizontal Process Strip */}
      <div className="about-process-strip" role="region" aria-label="Prediction workflow">
        <div className="container about-process-inner">
          <div className="proc-step">
            <span>01</span>
            <strong>Match Situation</strong>
          </div>
          <ArrowRight size={18} className="proc-arrow" aria-hidden="true" />
          <div className="proc-step">
            <span>02</span>
            <strong>Historical Patterns</strong>
          </div>
          <ArrowRight size={18} className="proc-arrow" aria-hidden="true" />
          <div className="proc-step">
            <span>03</span>
            <strong className="text-orange">Final Score Forecast</strong>
          </div>
        </div>
      </div>

      <div className="container">
        {/* Objective & Why Run Rate Falls Short */}
        <section className="analytics-section-block light-split-2">
          <div>
            <h2>Why run-rate projections fall short</h2>
            <p className="text-muted-dark">
              Multiplying current run rate by 20 assumes scoring stays linear regardless of wickets
              lost, ground size, or who is batting. Early wickets exaggerate noise while nine
              wickets in hand after over 12 routinely spark rapid acceleration.
            </p>
          </div>
          <div>
            <h2>Context-aware forecasting</h2>
            <p className="text-muted-dark">
              CricForecast estimates remaining runs using a Ridge baseline on overs left paired
              with XGBoost trained on 14 curated historical features — using only the 12 match
              inputs visible on a standard broadcast.
            </p>
          </div>
        </section>

        {/* Interactive System Architecture */}
        <section className="analytics-section-block" aria-labelledby="arch-heading">
          <h2 id="arch-heading">System architecture</h2>
          <div className="about-arch-row" role="list">
            {ARCH_STAGES.map((st, idx) => (
              <button
                key={st.title}
                type="button"
                role="listitem"
                className={`about-arch-step ${selectedStage === idx ? "is-active" : ""}`}
                onClick={() => setSelectedStage(idx)}
              >
                <span className="tabular-nums">0{idx + 1}</span>
                <strong>{st.title}</strong>
                <small>{st.sub}</small>
              </button>
            ))}
          </div>
          <p className="charcoal-insight-strip" role="status">
            <strong className="text-orange">{ARCH_STAGES[selectedStage].title}:</strong>{" "}
            {ARCH_STAGES[selectedStage].detail}
          </p>
        </section>

        {/* Stack & Dataset */}
        <section className="analytics-section-block light-split-2">
          <div>
            <h2>Technology stack</h2>
            <ul className="plain-list-light two-col-list">
              {STACK.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h2>Dataset &amp; attribution</h2>
            <p className="text-muted-dark">
              All IPL match records originate from{" "}
              <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
                Cricsheet <ExternalLink size={12} aria-hidden="true" />
              </a>{" "}
              and are used under the{" "}
              <a
                href="https://opendatacommons.org/licenses/by/1-0/"
                target="_blank"
                rel="noreferrer"
              >
                ODC-By 1.0 license
              </a>
              . Source code is released under MIT.
            </p>
            <p>
              <a
                href="https://github.com/mithunkarthik07/CricForecast"
                target="_blank"
                rel="noreferrer"
                className="inline-gh-light"
              >
                <GitBranch size={15} aria-hidden="true" />
                <span>github.com/mithunkarthik07/CricForecast</span>
              </a>
            </p>
          </div>
        </section>

        {/* Meet the Team — Clean Typographic Layout (zero profile cards) */}
        <section className="analytics-section-block" aria-labelledby="team-heading">
          <h2 id="team-heading">Meet the team</h2>
          <div className="team-typographic-grid">
            <div className="team-member-col">
              <h3>Mithun Karthik</h3>
              <ul>
                <li>Machine Learning and Model Selection</li>
                <li>UI/UX Design and Architecture</li>
                <li>FastAPI Backend Development</li>
              </ul>
            </div>

            <div className="team-member-col">
              <h3>Vignesh</h3>
              <ul>
                <li>Data Engineering</li>
                <li>Feature Engineering and Leakage Audits</li>
                <li>Frontend Engineering</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
