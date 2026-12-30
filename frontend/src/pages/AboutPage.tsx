import { ArrowRight, Cpu, Database, ExternalLink, GitBranch, Layers, Server, TrendingUp, Users } from "lucide-react";
import { PageId } from "../types";

interface AboutPageProps {
  onNavigate?: (page: PageId) => void;
}

const ARCH_STEPS = [
  { icon: Database, title: "Historical IPL Data", sub: "1,243 Cricsheet matches (2008–2026)" },
  { icon: Layers, title: "Data Preprocessing", sub: "Canonical teams, venues & over snapshots" },
  { icon: Cpu, title: "Feature Engineering", sub: "14 leak-free curated signals selected" },
  { icon: TrendingUp, title: "Hybrid ML Pipeline", sub: "Ridge rem-RR + XGBoost residual" },
  { icon: Server, title: "FastAPI Service", sub: "Validated 12-input REST endpoints" },
  { icon: ArrowRight, title: "Score Prediction", sub: "Projected total + over progression" },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <section className="page-section" aria-labelledby="about-heading">
      <div className="section-header">
        <div>
          <span className="eyebrow">Methodology &amp; Engineering</span>
          <h1 id="about-heading">About CricForecast</h1>
          <p className="muted">
            Built for transparent, reproducible first-innings IPL score prediction with strict
            chronological leakage controls.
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

      {/* Scope & Problem */}
      <div className="analytics-grid">
        <article className="panel-surface">
          <h2>Project Scope</h2>
          <p>
            CricForecast predicts the final Indian Premier League (IPL) first-innings total at the end
            of each completed over (overs 1 through 19) while the innings is still in progress, and
            compares the machine-learning forecast against the standard current run-rate projection.
          </p>
          <ul className="plain-list">
            <li>Standard 20-over regulation first innings only (super overs &amp; rain-reduced starts excluded).</li>
            <li>Manual 12-field match state entry with explicit unknown-batter support.</li>
            <li>Second-innings chase prediction, win probability, and live feeds are out of scope.</li>
          </ul>
        </article>

        <article className="panel-surface">
          <h2>Why Traditional Projected Score Falls Short</h2>
          <p>
            Multiplying current run rate by 20 assumes scoring stays linear regardless of match phase
            or wickets lost. Early powerplay overs swing wildly with one big over, and teams with 8–9
            wickets in hand accelerate sharply in overs 16–20.
          </p>
          <p className="muted">
            CricForecast learns smooth run-rate scaling via a Ridge baseline on remaining overs while
            letting XGBoost adjust for wickets in hand, partnership duration, conditional venue scoring,
            and batting-depth interactions.
          </p>
        </article>
      </div>

      {/* System Architecture Diagram */}
      <article className="panel-surface">
        <h2>End-to-End Architecture</h2>
        <p className="muted">
          Every stage uses a shared deterministic feature builder with strict pre-match cutoff dates.
        </p>
        <div className="arch-pipeline">
          {ARCH_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="arch-node-wrap">
                <div className="arch-node">
                  <div className="arch-icon">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <strong>{step.title}</strong>
                  <span>{step.sub}</span>
                </div>
                {idx < ARCH_STEPS.length - 1 && (
                  <ArrowRight size={16} className="arch-arrow" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </article>

      {/* Methodology & Tech Stack */}
      <div className="analytics-grid">
        <article className="panel-surface">
          <h2>Machine Learning Methodology</h2>
          <ul className="plain-list">
            <li>Chronological splits: 2023→2024 and 2023–2024→2025 validation; 2026 sealed until final test.</li>
            <li>2-fold validation compared Linear Regression, KNN, Random Forest, and XGBoost across 330 trials.</li>
            <li>
              Production package (<code>cricforecast-xgb-v1.3.0</code>) refits the locked 14-feature
              pipeline on 2023–2026.
            </li>
          </ul>
        </article>

        <article className="panel-surface">
          <h2>Technology Stack</h2>
          <div className="stack-pills">
            <span className="stack-pill">Python 3.11</span>
            <span className="stack-pill">XGBoost 3.2</span>
            <span className="stack-pill">scikit-learn</span>
            <span className="stack-pill">FastAPI &amp; Pydantic</span>
            <span className="stack-pill">React 19 + TypeScript</span>
            <span className="stack-pill">Vite</span>
            <span className="stack-pill">Three.js &amp; GSAP</span>
            <span className="stack-pill">GitHub Actions CI</span>
          </div>
        </article>
      </div>

      {/* Team Contributors */}
      <article className="panel-surface">
        <div className="card-head">
          <h2>Project Contributors</h2>
          <Users size={18} className="text-teal" aria-hidden="true" />
        </div>
        <div className="contributors-grid">
          <div className="contributor-card">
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

          <div className="contributor-card">
            <div className="contrib-avatar alt" aria-hidden="true">V</div>
            <div>
              <h3>Vignesh</h3>
              <ul className="plain-list compact">
                <li>Data Engineering &amp; Cricsheet Pipelines</li>
                <li>Feature Engineering &amp; Leakage Audits</li>
                <li>Frontend Engineering</li>
              </ul>
            </div>
          </div>
        </div>
      </article>

      {/* Attribution & Open Source */}
      <article className="panel-surface">
        <h2>Data Attribution &amp; Licence</h2>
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
    </section>
  );
}
