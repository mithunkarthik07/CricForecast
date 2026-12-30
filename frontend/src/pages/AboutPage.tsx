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
  { icon: Database, title: "Historical IPL Data", sub: "1,243 Cricsheet matches (2008–2026)" },
  { icon: Layers, title: "Data Preprocessing", sub: "Canonical teams, venues & over states" },
  { icon: Cpu, title: "Feature Engineering", sub: "14 curated cricket context signals" },
  { icon: TrendingUp, title: "Machine Learning Pipeline", sub: "Ridge remaining-RR + XGBoost model" },
  { icon: Server, title: "FastAPI Service", sub: "Validated 12-input prediction API" },
  { icon: ArrowRight, title: "Score Prediction", sub: "Final total & over-by-over curve" },
];

const TECH_STACK = [
  { icon: Terminal, name: "Python 3.11", role: "Data & ML pipeline" },
  { icon: TrendingUp, name: "XGBoost 3.2", role: "Residual score regressor" },
  { icon: Cpu, name: "scikit-learn", role: "Ridge baseline & preprocessing" },
  { icon: Server, name: "FastAPI & Pydantic", role: "Typed prediction endpoints" },
  { icon: Code2, name: "React 19 + TypeScript", role: "Frontend UI & state" },
  { icon: Sparkles, name: "Three.js & GSAP", role: "3D cricket ball & scroll canvas" },
  { icon: Layers, name: "Vite", role: "Production bundler" },
  { icon: Workflow, name: "GitHub Actions", role: "4-gate automated CI" },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <section className="page-section about-story-root" aria-labelledby="about-heading">
      {/* Header + 1. Why CricForecast Exists */}
      <div className="section-header">
        <div>
          <span className="editorial-kicker">The CricForecast Story</span>
          <h1 id="about-heading">About CricForecast</h1>
          <p className="muted">
            Built to give cricket fans and analysts a realistic, verifiable first-innings IPL total
            prediction from the match state at any completed over.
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

      {/* Alternating Editorial Story Section 1 & 2 */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">01</span>
          <h2>Why CricForecast Exists</h2>
          <p>
            Broadcast graphics during an IPL first innings almost always display one baseline number:
            current run rate multiplied by 20. CricForecast replaces that single-variable guess with
            a transparent forecast trained on how modern IPL innings actually finish.
          </p>
          <ul className="plain-list">
            <li>Covers standard 20-over IPL first innings from over 1 through over 19.</li>
            <li>Accepts the 12 match-state details visible to any viewer at the end of an over.</li>
            <li>Includes explicit handling when an incoming batter is new or unknown.</li>
          </ul>
        </article>

        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">02</span>
          <h2>Limitations of Traditional Score Projection</h2>
          <p>
            Simple <span className="tabular-nums">CRR × 20</span> treats every over as identical. One
            maiden or six-hit in over 3 whips the projected score by 30 runs, while in over 14 it
            barely separates a side 7 wickets down from a side with two set batters and nine wickets in
            hand.
          </p>
          <p className="muted">
            Death-overs hitting, venue boundary sizes, and wickets remaining drive non-linear jumps
            in scoring rate that linear multiplication misses.
          </p>
        </article>
      </div>

      <SeamDivider />

      {/* 3. How Our Prediction System Works (Expanded Diagram) */}
      <article className="editorial-block arch-feature-block">
        <div className="arch-header-with-motif">
          <div>
            <span className="story-index tabular-nums">03</span>
            <h2>How Our Prediction System Works</h2>
            <p className="muted">
              A Ridge baseline estimates remaining run rate smoothly, then XGBoost learns the residual
              shift from venue history, active batters, and batting depth.
            </p>
          </div>
          <PitchGroundLines />
        </div>

        <div className="arch-pipeline-expanded" role="list" aria-label="CricForecast prediction pipeline">
          {ARCH_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="arch-node-wrap" role="listitem">
                <div className="arch-node expanded">
                  <div className="arch-icon">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <strong>{step.title}</strong>
                  <span>{step.sub}</span>
                </div>
                {idx < ARCH_STEPS.length - 1 && (
                  <ArrowRight size={17} className="arch-arrow" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </article>

      <SeamDivider />

      {/* 4. Dataset & Methodology + 5. Technology Stack */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">04</span>
          <h2>Dataset and Methodology</h2>
          <p>
            Ball-by-ball records from <strong>1,243 IPL matches (2008–2026)</strong> establish
            historical player and venue context without future data leakage — every snapshot only sees
            matches played before that match date.
          </p>
          <ul className="plain-list">
            <li>Chronological validation: 2023→2024 and 2023–2024→2025 folds.</li>
            <li>Out-of-sample evaluation: 2026 IPL season kept separate during tuning.</li>
            <li>Production model (<code>cricforecast-xgb-v1.3.0</code>) refit across 2023–2026.</li>
          </ul>
        </article>

        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">05</span>
          <h2>Technology Stack</h2>
          <div className="tech-grid">
            {TECH_STACK.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.name} className="tech-item">
                  <Icon size={16} className="text-teal" aria-hidden="true" />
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

      {/* 6. Developers + 7. Open-source & Attribution */}
      <div className="about-story-pair">
        <article className="editorial-block story-prose">
          <span className="story-index tabular-nums">06</span>
          <h2>Developers</h2>
          <div className="contributors-editorial">
            <div className="contributor-row">
              <div className="contrib-avatar" aria-hidden="true">MK</div>
              <div>
                <h3>Mithun Karthik</h3>
                <ul className="plain-list compact">
                  <li>Machine Learning and Model Selection</li>
                  <li>UI/UX Design and Architecture</li>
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
          <h2>Open-Source &amp; Data Attribution</h2>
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
