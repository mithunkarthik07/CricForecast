import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { PageId } from "../types";
import { CricLogo } from "./CricLogo";

export const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "predictor", label: "Predictor" },
  { id: "analytics", label: "Analytics" },
  { id: "performance", label: "Model Performance" },
  { id: "about", label: "About" },
];

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleNav = (page: PageId) => {
    setMobileOpen(false);
    onNavigate(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const isTransparentTop = currentPage === "home" && !scrolled && !mobileOpen;

  return (
    <header className={`site-header ${isTransparentTop ? "header-transparent" : "header-frosted"}`}>
      <div className="header-inner">
        <button
          type="button"
          className="brand"
          onClick={() => handleNav("home")}
          aria-label="CricForecast Home"
        >
          <CricLogo size={34} />
          <span className="brand-wordmark">
            Cric<span className="brand-accent">Forecast</span>
          </span>
        </button>

        <nav className="desktop-nav" aria-label="Primary navigation">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <li key={item.id} className="nav-item">
                  <button
                    type="button"
                    className={`nav-link ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => handleNav(item.id)}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        className="nav-active-bar"
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-actions">
          {currentPage !== "predictor" && (
            <button
              type="button"
              className="btn-nav-cta"
              onClick={() => handleNav("predictor")}
              aria-label="Start live match prediction"
            >
              <span>Start Prediction</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-nav-drawer" className="mobile-drawer" role="region" aria-label="Mobile navigation">
          <ul className="mobile-nav-list">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`mobile-nav-link ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => handleNav(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
          {currentPage !== "predictor" && (
            <button
              type="button"
              className="btn-primary mobile-drawer-cta"
              onClick={() => handleNav("predictor")}
            >
              Start Prediction
            </button>
          )}
        </div>
      )}
    </header>
  );
}
