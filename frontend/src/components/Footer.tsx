import { useEffect, useRef, useState } from "react";
import { GitBranch, ExternalLink } from "lucide-react";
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

  const baseUrl = import.meta.env.BASE_URL || "/";

  const handleLinkNav = (id: PageId) => {
    onNavigate(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <footer ref={footerRef} className={`site-footer ${revealed ? "footer-revealed" : ""}`}>
      <div
        className="footer-stadium-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${baseUrl}images/stadium-hero.webp)` }}
      />
      <div className="footer-watermark" aria-hidden="true">
        CricForecast
      </div>

      <div className="footer-glass-surface">
        <div className="footer-inner-grid">
          <div className="footer-brand-col">
            <div className="footer-brand-row">
              <CricLogo size={32} />
              <span className="footer-brand-title">
                Cric<span className="brand-accent">Forecast</span>
              </span>
            </div>
            <p className="footer-description">
              IPL first-innings score prediction engine combining live match state, historical
              cricket context, and a calibrated Ridge + XGBoost residual model.
            </p>
            <div className="footer-badges">
              <span className="footer-pill">ODC-By 1.0 Data</span>
              <span className="footer-pill">MIT Source</span>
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
            <h2 className="footer-col-heading">Project &amp; Attribution</h2>
            <p className="footer-meta-line">
              Built by <strong>Mithun Karthik</strong> (ML, UI/UX, Backend) &amp;{" "}
              <strong>Vignesh</strong> (Data, Features, Frontend).
            </p>
            <p className="footer-meta-line">
              Data sourced from{" "}
              <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
                Cricsheet <ExternalLink size={12} aria-hidden="true" />
              </a>{" "}
              under{" "}
              <a
                href="https://opendatacommons.org/licenses/by/1-0/"
                target="_blank"
                rel="noreferrer"
              >
                ODC-By 1.0
              </a>
              .
            </p>
            <a
              className="footer-repo-link"
              href="https://github.com/mithunkarthik07/CricForecast"
              target="_blank"
              rel="noreferrer"
            >
              <GitBranch size={16} aria-hidden="true" />
              <span>GitHub Repository</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
