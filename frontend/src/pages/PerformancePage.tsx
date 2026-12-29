import { HELD_OUT_2026_RESULTS, VALIDATION_RESULTS } from "../data/mockData";

export function PerformancePage() {
  const maxMae = Math.max(...VALIDATION_RESULTS.map((r) => r.meanMae));

  return (
    <section className="page-section" aria-labelledby="performance-heading">
      <h1 id="performance-heading">Model Performance &amp; Validation</h1>
      <p className="muted">
        Chronological validation results (2023–2025) are kept strictly separate from the locked
        2026 held-out test evaluation.
      </p>

      <article className="card">
        <div className="results-header">
          <h2>Locked 2026 Held-Out Test Results</h2>
          <span className="badge">{HELD_OUT_2026_RESULTS.modelVersion}</span>
        </div>
        <p className="muted">
          Evaluated once on {HELD_OUT_2026_RESULTS.testMatches} eligible 2026 matches (
          {HELD_OUT_2026_RESULTS.testRows.toLocaleString()} over-end snapshots) using the frozen
          2023–2025 pipeline.
        </p>

        <div className="kpi-grid">
          <div className="kpi-card highlight">
            <span className="kpi-label">XGBoost Held-Out MAE</span>
            <strong className="kpi-value">{HELD_OUT_2026_RESULTS.mlModel.mae} runs</strong>
            <span className="kpi-note">
              RMSE {HELD_OUT_2026_RESULTS.mlModel.rmse} · R² (Rem){" "}
              {HELD_OUT_2026_RESULTS.mlModel.r2Rem}
            </span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Run-Rate Baseline MAE</span>
            <strong className="kpi-value">{HELD_OUT_2026_RESULTS.baseline.mae} runs</strong>
            <span className="kpi-note">
              RMSE {HELD_OUT_2026_RESULTS.baseline.rmse} · R² (Total){" "}
              {HELD_OUT_2026_RESULTS.baseline.r2Total}
            </span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">2026 MAE by Key Overs</span>
            <strong className="kpi-value">
              O6: {HELD_OUT_2026_RESULTS.mlModel.o6Mae} · O15: {HELD_OUT_2026_RESULTS.mlModel.o15Mae}
            </strong>
            <span className="kpi-note">
              O10: {HELD_OUT_2026_RESULTS.mlModel.o10Mae} · O19: {HELD_OUT_2026_RESULTS.mlModel.o19Mae}
            </span>
          </div>
        </div>
      </article>

      <article className="card">
        <h2>Chronological Validation Comparison (2023→2024 &amp; 2023–2024→2025)</h2>
        <div className="bar-chart" aria-label="Validation MAE comparison chart">
          {VALIDATION_RESULTS.map((row) => (
            <div key={row.family} className="bar-row">
              <span className="bar-label">
                {row.family} {row.selected ? "★" : ""}
              </span>
              <div className="bar-track">
                <div
                  className={`bar-fill ${row.selected ? "bar-selected" : ""}`}
                  style={{ width: `${(row.meanMae / maxMae) * 100}%` }}
                />
              </div>
              <span className="bar-value">{row.meanMae.toFixed(2)} MAE</span>
            </div>
          ))}
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Model Family</th>
                <th>Stage</th>
                <th>Feats</th>
                <th>Mean MAE</th>
                <th>Mean RMSE</th>
                <th>R² (Rem)</th>
                <th>O6</th>
                <th>O10</th>
                <th>O15</th>
                <th>O19</th>
              </tr>
            </thead>
            <tbody>
              {VALIDATION_RESULTS.map((r) => (
                <tr key={r.family} className={r.selected ? "row-selected" : ""}>
                  <td>
                    {r.family} {r.selected ? "(Selected)" : ""}
                  </td>
                  <td>
                    <code>{r.stage}</code>
                  </td>
                  <td>{r.features}</td>
                  <td>{r.meanMae.toFixed(2)}</td>
                  <td>{r.meanRmse.toFixed(2)}</td>
                  <td>{r.r2Rem.toFixed(3)}</td>
                  <td>{r.o6Mae.toFixed(2)}</td>
                  <td>{r.o10Mae.toFixed(2)}</td>
                  <td>{r.o15Mae.toFixed(2)}</td>
                  <td>{r.o19Mae.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
