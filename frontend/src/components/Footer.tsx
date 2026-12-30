import { useEffect, useRef, useState } from "react";
import { ArrowUp, ExternalLink, GitBranch } from "lucide-react";
import { PageId } from "../types";
import { CricLogo } from "./CricLogo";
import { NAV_ITEMS } from "./Navbar";

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleLinkNav = (id: PageId) => {
    onNavigate(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer ref={footerRef} className={`site-footer ${revealed ? "footer-revealed" : ""}`}>
      <div className="footer-watermark" aria-hidden="true">
        CricForecast
      </div>

      <div className="footer-surface">
        <div className="footer-inner-grid">
          <div className="footer-brand-col">
            <div className="footer-brand-row">
              <CricLogo size={30} />
              <span className="footer-brand-title">
                Cric<span className="text-orange">Forecast</span>
              </span>
            </div>
            <p className="footer-description">
              IPL first-innings score prediction built on live match state, historical scoring
              context, and transparent model evaluation.
            </p>
            <div className="footer-license-line">
              <span>ODC-By 1.0 Dataset</span>
              <span aria-hidden="true">·</span>
              <span>MIT Source</span>
            </div>
          </div>

          <div className="footer-links-col">
            <h2 className="footer-col-heading">Explore</h2>
            <ul className="footer-nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="footer-link-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkNav(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-meta-col">
            <div className="footer-meta-top">
              <h2 className="footer-col-heading">Project &amp; Attribution</h2>
              <button
                type="button"
                className="btn-back-top"
                onClick={scrollToTop}
                aria-label="Back to top"
              >
                <span>Back to top</span>
                <ArrowUp size={14} aria-hidden="true" />
              </button>
            </div>
            <p className="footer-meta-line">
              Built by <strong>Mithun Karthik</strong> (ML, UI/UX, Backend) &amp;{" "}
              <strong>Vignesh</strong> (Data, Features, Frontend).
            </p>
            <p className="footer-meta-line">
              Data sourced from{" "}
              <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
                Cricsheet <ExternalLink size={12} aria-hidden="true" />
              </a>{" "}
              under ODC-By 1.0.
            </p>
            <a
              href="https://github.com/mithunkarthik07/CricForecast"
              target="_blank"
              rel="noreferrer"
              className="footer-repo-btn"
            >
              <GitBranch size={15} aria-hidden="true" />
              <span>GitHub Repository</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
