import { KeyboardEvent, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AnalyticsTabId } from "../App";
import { PageId } from "../types";

export interface AccordionItem {
  id: string;
  title: string;
  description: string;
  image: string;
  targetPage: PageId;
  analyticsTab?: AnalyticsTabId;
  ctaLabel: string;
}

const ACCORDION_ITEMS: AccordionItem[] = [
  {
    id: "batting",
    title: "Batting Performance",
    description:
      "Compare team first-innings averages, scoring trends across 2023–2025, and featured batter strike rates.",
    image: "images/accordion-batting.webp",
    targetPage: "analytics",
    analyticsTab: "batters",
    ctaLabel: "Explore Batting",
  },
  {
    id: "bowling",
    title: "Bowling Performance",
    description:
      "Inspect how innings phase run rates and wickets lost constrain scoring from overs 7 through 19.",
    image: "images/accordion-bowling.webp",
    targetPage: "analytics",
    analyticsTab: "bowling",
    ctaLabel: "View Containment",
  },
  {
    id: "venue",
    title: "Venue Intelligence",
    description:
      "Compare high-scoring grounds such as Bengaluru and Kolkata against lower-scoring venues in Chennai and Lucknow.",
    image: "images/accordion-venue.webp",
    targetPage: "analytics",
    analyticsTab: "venues",
    ctaLabel: "Compare Venues",
  },
  {
    id: "situations",
    title: "Match Situations",
    description:
      "Enter any completed over from 1 to 19 to see how wickets in hand and set batters shift the final score.",
    image: "images/accordion-situations.webp",
    targetPage: "predictor",
    ctaLabel: "Open Predictor",
  },
  {
    id: "performance",
    title: "Model Performance",
    description:
      "Review chronological validation (16.00 runs MAE) and 2026 evaluation (18.15 runs MAE) against the run-rate baseline.",
    image: "images/accordion-performance.webp",
    targetPage: "performance",
    ctaLabel: "Read Evaluation",
  },
];

interface ImageAccordionProps {
  onNavigate: (page: PageId) => void;
  onOpenAnalyticsTab?: (tab: AnalyticsTabId) => void;
}

export function ImageAccordion({ onNavigate, onOpenAnalyticsTab }: ImageAccordionProps) {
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

  const handleOpen = (item: AccordionItem) => {
    if (item.targetPage === "analytics" && item.analyticsTab && onOpenAnalyticsTab) {
      onOpenAnalyticsTab(item.analyticsTab);
    } else {
      onNavigate(item.targetPage);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <section className="home-band band-offwhite" aria-labelledby="accordion-heading">
      <div className="container">
        <div className="section-head-editorial">
          <span className="kicker-orange">Explore analytics</span>
          <h2 id="accordion-heading">Five angles on a first innings</h2>
          <p className="text-muted-dark">
            Hover, focus, or tap any panel to dive into the data behind each prediction.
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
                    <span className="accordion-num tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="accordion-title">{item.title}</span>
                  </button>

                  <div className="accordion-body">
                    <p className="accordion-desc">{item.description}</p>
                    <button
                      type="button"
                      className="accordion-cta"
                      onClick={() => handleOpen(item)}
                    >
                      <span>{item.ctaLabel}</span>
                      <ArrowRight size={14} aria-hidden="true" />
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
