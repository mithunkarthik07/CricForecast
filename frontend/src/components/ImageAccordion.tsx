import { KeyboardEvent, useState } from "react";
import { ArrowRight } from "lucide-react";
import { PageId } from "../types";

export interface AccordionItem {
  id: string;
  tag: string;
  title: string;
  description: string;
  image: string;
  targetPage: PageId;
  ctaLabel: string;
}

const ACCORDION_ITEMS: AccordionItem[] = [
  {
    id: "batting",
    tag: "Batting Intelligence",
    title: "Batting Performance",
    description:
      "Track crease run rates, boundary pressure, and active partnership tempo across powerplay, middle, and death overs.",
    image: "images/accordion-batting.webp",
    targetPage: "analytics",
    ctaLabel: "Inspect Batting Data",
  },
  {
    id: "bowling",
    tag: "Opposition Control",
    title: "Bowling Performance",
    description:
      "Measure how bowling units contain late acceleration and force wicket clusters between overs 10 and 19.",
    image: "images/accordion-bowling.webp",
    targetPage: "analytics",
    ctaLabel: "Explore Opposition Stats",
  },
  {
    id: "venue",
    tag: "Ground Factors",
    title: "Venue Intelligence",
    description:
      "Compare high-scoring grounds like Bengaluru & Eden Gardens against tactical surfaces in Chennai & Lucknow.",
    image: "images/accordion-venue.webp",
    targetPage: "analytics",
    ctaLabel: "Compare IPL Venues",
  },
  {
    id: "situations",
    tag: "Live Match Engine",
    title: "Match Situations",
    description:
      "Simulate over-end match states from over 1 to 19, including early collapses, set pairs, and unknown incoming batters.",
    image: "images/accordion-situations.webp",
    targetPage: "predictor",
    ctaLabel: "Launch Score Predictor",
  },
  {
    id: "performance",
    tag: "Model Accuracy",
    title: "Model Performance",
    description:
      "Compare chronological validation (16.00 runs MAE) and 2026 evaluation (18.15 runs MAE) against traditional run rate.",
    image: "images/accordion-performance.webp",
    targetPage: "performance",
    ctaLabel: "View Evaluation Metrics",
  },
];

interface ImageAccordionProps {
  onNavigate: (page: PageId) => void;
}

export function ImageAccordion({ onNavigate }: ImageAccordionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const baseUrl = import.meta.env.BASE_URL || "/";

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveIndex((idx + 1) % ACCORDION_ITEMS.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveIndex((idx - 1 + ACCORDION_ITEMS.length) % ACCORDION_ITEMS.length);
    }
  };

  return (
    <section className="home-section" aria-labelledby="accordion-heading">
      <div className="container">
        <div className="section-intro">
          <span className="editorial-kicker">Explore Cricket Analytics</span>
          <h2 id="accordion-heading">Five lenses on an IPL first innings</h2>
          <p className="muted">
            Select a category to jump straight into historical team trends, venue par scores, live
            match scenarios, or model benchmarks.
          </p>
        </div>

        <div className="accordion-track" role="region" aria-label="Cricket analytics modules">
          {ACCORDION_ITEMS.map((item, idx) => {
            const expanded = idx === activeIndex;
            return (
              <div
                key={item.id}
                className={`accordion-panel ${expanded ? "is-expanded" : ""}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                <div
                  className="accordion-bg"
                  style={{ backgroundImage: `url(${baseUrl}${item.image})` }}
                  aria-hidden="true"
                />
                <div className="accordion-scrim" aria-hidden="true" />

                <div className="accordion-content">
                  <button
                    type="button"
                    className="accordion-header-btn"
                    aria-expanded={expanded}
                    onClick={() => setActiveIndex(idx)}
                  >
                    <span className="accordion-tag">{item.tag}</span>
                    <span className="accordion-title">{item.title}</span>
                  </button>

                  <div className="accordion-body">
                    <p className="accordion-desc">{item.description}</p>
                    <button
                      type="button"
                      className="accordion-cta"
                      onClick={() => {
                        onNavigate(item.targetPage);
                        window.scrollTo({ top: 0, behavior: "auto" });
                      }}
                    >
                      <span>{item.ctaLabel}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
