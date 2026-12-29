import { useState } from "react";
import { AboutPage } from "./pages/AboutPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { HomePage } from "./pages/HomePage";
import { PerformancePage } from "./pages/PerformancePage";
import { PredictorPage } from "./pages/PredictorPage";
import { PageId } from "./types";

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "predictor", label: "Predictor" },
  { id: "analytics", label: "Analytics" },
  { id: "performance", label: "Model Performance" },
  { id: "about", label: "About" },
];

export function App() {
  const [page, setPage] = useState<PageId>("home");

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setPage("home")}
            aria-label="CricForecast Home"
          >
            <span className="brand-mark" aria-hidden="true">
              CF
            </span>
            <span>CricForecast</span>
          </button>

          <nav aria-label="Primary navigation">
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`nav-link ${page === item.id ? "active" : ""}`}
                    aria-current={page === item.id ? "page" : undefined}
                    onClick={() => setPage(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="main-content" tabIndex={-1}>
        {page === "home" && <HomePage onNavigate={setPage} />}
        {page === "predictor" && <PredictorPage />}
        {page === "analytics" && <AnalyticsPage />}
        {page === "performance" && <PerformancePage />}
        {page === "about" && <AboutPage />}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>
            Data sourced from{" "}
            <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
              Cricsheet
            </a>{" "}
            (ODC-By 1.0)
          </span>
          <span>
            <a
              href="https://github.com/mithunkarthik07/CricForecast"
              target="_blank"
              rel="noreferrer"
            >
              GitHub Repository
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
