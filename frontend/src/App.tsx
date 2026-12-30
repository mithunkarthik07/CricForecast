import { useState } from "react";
import { AboutPage } from "./pages/AboutPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { HomePage } from "./pages/HomePage";
import { PerformancePage } from "./pages/PerformancePage";
import { PredictorPage, PredictorTransferState } from "./pages/PredictorPage";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { PageTransition } from "./components/PageTransition";
import { CricketBatCursor } from "./components/CricketBatCursor";
import { PageId } from "./types";

export type AnalyticsTabId =
  | "overview"
  | "teams"
  | "venues"
  | "batters"
  | "bowling"
  | "situations";

export function App() {
  const [page, setPage] = useState<PageId>("home");
  const [predictorPreset, setPredictorPreset] = useState<PredictorTransferState | undefined>(
    undefined
  );
  const [analyticsInitialTab, setAnalyticsInitialTab] = useState<AnalyticsTabId>("overview");

  const openPredictorWith = (preset?: PredictorTransferState) => {
    setPredictorPreset(preset ? { ...preset, _nonce: Date.now() } : undefined);
    setPage("predictor");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const openAnalyticsTab = (tab: AnalyticsTabId) => {
    setAnalyticsInitialTab(tab);
    setPage("analytics");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <div className="app-shell">
      <CricketBatCursor />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Navbar currentPage={page} onNavigate={setPage} />

      <main
        id="main-content"
        className={`main-content ${
          page === "home" || page === "predictor" ? "main-content-flush" : ""
        }`}
        tabIndex={-1}
      >
        <PageTransition pageKey={page}>
          {page === "home" && (
            <HomePage
              onNavigate={setPage}
              onOpenPredictorDemo={openPredictorWith}
              onOpenAnalyticsTab={openAnalyticsTab}
            />
          )}
          {page === "predictor" && <PredictorPage preset={predictorPreset} />}
          {page === "analytics" && (
            <AnalyticsPage
              initialTab={analyticsInitialTab}
              onTryInPredictor={(partial) => openPredictorWith(partial)}
            />
          )}
          {page === "performance" && <PerformancePage />}
          {page === "about" && <AboutPage onNavigate={setPage} />}
        </PageTransition>
      </main>

      <Footer onNavigate={setPage} />
    </div>
  );
}

export default App;
