import { useState } from "react";
import {
  ArrowRight,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  GitBranch,
  Layers,
  Server,
  Sparkles,
  Terminal,
  TrendingUp,
  Workflow,
} from "lucide-react";
import { PitchGroundLines, SeamDivider } from "../components/CricketMotifs";
import { PageId } from "../types";

interface AboutPageProps {
  onNavigate?: (page: PageId) => void;
}

const ARCH_STEPS = [
  {
    icon: Database,
    title: "Historical IPL Data",
    sub: "1,243 Cricsheet matches (2008–2026)",
    detail:
      "Ball-by-ball first-innings deliveries from Cricsheet are normalized by franchise identity, venue, and innings phase before any model sees them.",
  },
  {
    icon: Layers,
    title: "Data Preprocessing",
    sub: "Canonical teams, venues & over states",
    detail:
      "Only regulation 20-over matches are included, preserving exact scores, wickets, and active batters at the end of overs 1 through 19.",
  },
  {
    icon: Cpu,
    title: "Feature Engineering",
    sub: "14 curated cricket context signals",
    detail:
      "Pre-match priors compute venue scoring expectations, team batting depth, opposition bowling control, and active batter tempo using strict pre-match dates.",
  },
  {
    icon: TrendingUp,
    title: "Hybrid ML Pipeline",
    sub: "Ridge baseline + XGBoost residual",
    detail:
      "A Ridge regressor models smooth remaining run rate, while XGBoost adjusts for non-linear wickets-in-hand jumps, partnership stability, and ground characteristics.",
  },
  {
    icon: Server,
    title: "FastAPI Service",
    sub: "Validated 12-input REST API",
    detail:
      "Pydantic schemas validate overs, wickets, batter counts, and unknown-batter slots before running inference and returning exact JSON forecasts.",
  },
  {
    icon: ArrowRight,
    title: "Score Prediction",
    sub: "Projected total & over progression",
    detail:
      "The frontend presents the predicted final total, remaining runs, required rate, and over-by-over comparison against naive run rate.",
  },
];

const TECH_STACK = [
  { icon: Terminal, name: "Python 3.11", role: "Data & ML pipeline" },
  { icon: TrendingUp, name: "XGBoost 3.2", role: "Residual score regressor" },
  { icon: Cpu, name: "scikit-learn", role: "Ridge baseline & preprocessing" },
  { icon: Server, name: "FastAPI & Pydantic", role: "Typed prediction API" },
  { icon: Code2, name: "React 19 + TypeScript", role: "Frontend UI & state" },
  { icon: Sparkles, name: "Three.js & GSAP", role: "3D cricket ball & scroll canvas" },
  { icon: Layers, name: "Vite", role: "Production bundler" },
  { icon: Workflow, name: "GitHub Actions", role: "Automated CI verification" },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [activeArchIdx, setActiveArchIdx] = useState(0);
  const currentArch = ARCH_STEPS[activeArchIdx];

  return (
    <section className="page-section about-story-root" aria-labelledby="about-heading">
      <div className="section-header">
        <div>
          <span className="editorial-kicker">The CricForecast story</span>
          <h1 id="about-heading">About CricForecast</h1>
          <p className="muted">
            Built to give cricket fans and analysts a realistic, verifiable IPL first-innings score
            prediction at the end of any completed over.
          </p>
        </div>
        {onNavigate && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onNavigate("predictor");
              window.scrollTo({ top: 0, behavior: "auto" });
            }}
          >
            Open Predictor
          </button>
        )}
      </div>

      {/* 01 & 02: Why built & Run-rate limitations */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">01</span>
          <h2>Why CricForecast was built</h2>
          <p>
            During a first innings, broadcasts almost always show one simple projection: current run
            rate multiplied by 20. CricForecast replaces that single-number assumption with a clear
            forecast shaped by real IPL scoring behaviour.
          </p>
          <ul className="plain-list">
            <li>Designed for standard 20-over IPL first innings from over 1 through over 19.</li>
            <li>Requires only the 12 match details visible during any live broadcast.</li>
            <li>Supports incoming or unrecorded batters cleanly via league-prior fallbacks.</li>
          </ul>
        </article>

        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">02</span>
          <h2>Limitations of traditional run-rate projections</h2>
          <p>
            Multiplying current run rate by 20 treats every over identically. One tight powerplay over
            pulls early projections sharply downward, while late innings with nine wickets in hand
            regularly accelerate far past simple linear pace.
          </p>
          <p className="muted">
            Wickets remaining, ground dimensions, settled batters, and death-overs hitting create
            non-linear jumps that linear multiplication misses.
          </p>
        </article>
      </div>

      <SeamDivider />

      {/* 03: Context-aware prediction + Interactive Architecture Diagram */}
      <article className="editorial-block arch-feature-block">
        <div className="arch-header-with-motif">
          <div>
            <span className="story-index tabular-nums">03</span>
            <h2>How context-aware prediction works</h2>
            <p className="muted">
              Select any stage in the pipeline below to inspect how match state transforms into a
              predicted final total.
            </p>
          </div>
          <PitchGroundLines />
        </div>

        <div className="arch-pipeline-expanded" role="list" aria-label="Interactive architecture diagram">
          {ARCH_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const selected = idx === activeArchIdx;
            return (
              <div key={step.title} className="arch-node-wrap" role="listitem">
                <button
                  type="button"
                  onClick={() => setActiveArchIdx(idx)}
                  className={`arch-node expanded interactive ${selected ? "is-selected" : ""}`}
                >
                  <div className="arch-icon">
                    <Icon size={19} aria-hidden="true" />
                  </div>
                  <strong>{step.title}</strong>
                  <span>{step.sub}</span>
                </button>
                {idx < ARCH_STEPS.length - 1 && (
                  <ArrowRight size={17} className="arch-arrow" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>

        <div className="arch-detail-bar" role="status">
          <strong className="text-orange">{currentArch.title}:</strong>
          <span>{currentArch.detail}</span>
        </div>
      </article>

      <SeamDivider />

      {/* 04 & 05: ML Methodology & Tech Stack */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">04</span>
          <h2>Machine learning methodology</h2>
          <p>
            Historical data from <strong>1,243 IPL matches (2008–2026)</strong> computes time-safe
            team, venue, and batter statistics using only games completed before each match date.
          </p>
          <ul className="plain-list">
            <li>Chronological validation: 2023→2024 and 2023–2024→2025 folds.</li>
            <li>2026 IPL season kept separate during development to test out-of-sample error.</li>
            <li>Production model (<code>cricforecast-xgb-v1.3.0</code>) refit across 2023–2026.</li>
          </ul>
        </article>

        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">05</span>
          <h2>Technology stack</h2>
          <div className="tech-grid">
            {TECH_STACK.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.name} className="tech-item">
                  <Icon size={16} className="text-orange" aria-hidden="true" />
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.role}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      <SeamDivider />

      {/* 06 & 07: Contributors & Cricsheet Attribution */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">06</span>
          <h2>Project contributors</h2>
          <div className="contributors-editorial">
            <div className="contributor-row">
              <div className="contrib-avatar" aria-hidden="true">MK</div>
              <div>
                <h3>Mithun Karthik</h3>
                <ul className="plain-list compact">
                  <li>Machine Learning &amp; Model Selection</li>
                  <li>UI/UX Design &amp; Architecture</li>
                  <li>FastAPI Backend Development</li>
                </ul>
              </div>
            </div>

            <div className="contributor-row">
              <div className="contrib-avatar alt" aria-hidden="true">V</div>
              <div>
                <h3>Vignesh</h3>
                <ul className="plain-list compact">
                  <li>Data Engineering</li>
                  <li>Feature Engineering</li>
                  <li>Frontend Development</li>
                </ul>
              </div>
            </div>
          </div>
        </article>

        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">07</span>
          <h2>Dataset attribution &amp; licensing</h2>
          <p>
            All IPL ball-by-ball match records originate from{" "}
            <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
              Cricsheet <ExternalLink size={12} aria-hidden="true" />
            </a>{" "}
            and are used under the{" "}
            <a
              href="https://opendatacommons.org/licenses/by/1-0/"
              target="_blank"
              rel="noreferrer"
            >
              Open Data Commons Attribution License 1.0 (ODC-By)
            </a>
            . Original CricForecast source code is licensed under the MIT License.
          </p>
          <p>
            Source repository:{" "}
            <a
              href="https://github.com/mithunkarthik07/CricForecast"
              target="_blank"
              rel="noreferrer"
              className="inline-repo-link"
            >
              <GitBranch size={15} aria-hidden="true" />
              <span>github.com/mithunkarthik07/CricForecast</span>
            </a>
          </p>
        </article>
      </div>
    </section>
  );
}
