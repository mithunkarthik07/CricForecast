import { useState } from "react";
import { AboutPage } from "./pages/AboutPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { HomePage } from "./pages/HomePage";
import { PerformancePage } from "./pages/PerformancePage";
import { PredictorPage } from "./pages/PredictorPage";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { PageTransition } from "./components/PageTransition";
import { PageId } from "./types";

export function App() {
  const [page, setPage] = useState<PageId>("home");

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Navbar currentPage={page} onNavigate={setPage} />

      <main
        id="main-content"
        className={`main-content ${page === "home" ? "main-content-home" : ""}`}
        tabIndex={-1}
      >
        <PageTransition pageKey={page}>
          {page === "home" && <HomePage onNavigate={setPage} />}
          {page === "predictor" && <PredictorPage />}
          {page === "analytics" && <AnalyticsPage />}
          {page === "performance" && <PerformancePage />}
          {page === "about" && <AboutPage onNavigate={setPage} />}
        </PageTransition>
      </main>

      <Footer onNavigate={setPage} />
    </div>
  );
}

export default App;
