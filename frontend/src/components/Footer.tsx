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

  return (
    <footer ref={footerRef} className={`site-footer ${revealed ? "footer-revealed" : ""}`}>
      <div className="footer-inner">
        <div className="footer-top-row">
          <div className="footer-brand-block">
            <div className="footer-brand-lockup">
              <CricLogo size={36} />
              <span className="footer-big-wordmark">CricForecast</span>
            </div>
            <p className="footer-tagline">
              Independent IPL first-innings score prediction built on historical Cricsheet data and
              transparent machine learning evaluation.
            </p>
          </div>

          <button
            type="button"
            className="btn-back-top"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
          >
            <span>Back to top</span>
            <ArrowUp size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="footer-columns">
          <div>
            <h2 className="footer-heading">Pages</h2>
            <ul className="footer-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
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

          <div>
            <h2 className="footer-heading">Source &amp; License</h2>
            <p className="footer-copy">
              Match records from{" "}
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
              . Application source code licensed under MIT.
            </p>
            <a
              href="https://github.com/mithunkarthik07/CricForecast"
              target="_blank"
              rel="noreferrer"
              className="footer-github-link"
            >
              <GitBranch size={14} aria-hidden="true" />
              <span>GitHub Repository</span>
            </a>
          </div>

          <div>
            <h2 className="footer-heading">Contributors</h2>
            <p className="footer-copy">
              <strong>Mithun Karthik</strong> — Machine Learning, UI/UX, Backend
            </p>
            <p className="footer-copy">
              <strong>Vignesh</strong> — Data Engineering, Features, Frontend
            </p>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span>
            Independent academic &amp; open-source project. Not affiliated with the IPL, BCCI, or
            any franchise.
          </span>
          <span className="tabular-nums">CricForecast · v1.3.0</span>
        </div>
      </div>
    </footer>
  );
}
