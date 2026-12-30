import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { EvaluationApiResponse, fetchEvaluation } from "../api/client";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { HorizontalComparisonChart, OverCurveChart } from "../components/ComparisonChart";
import {
  HELD_OUT_2026_RESULTS,
  VALIDATION_OVER_MAE,
  VALIDATION_RESULTS,
  ValidationRow,
} from "../data/mockData";

const FAMILY_LABELS: Record<string, string> = {
  xgboost: "XGBoost Regressor (Hybrid Ridge + XGB)",
  linear_regression: "Linear Regression",
  random_forest: "Random Forest",
  knn: "KNN Regressor",
  run_rate_baseline: "Run-rate baseline (CRR × 20)",
};

const STAGE_LABELS: Record<string, string> = {
  stage_2_curated_domain: "Curated Historical Features (14)",
  stage_1_match_state: "Match State Features (7)",
  none: "Simple Run Rate Formula",
};

const METRIC_DEFINITIONS = [
  {
    term: "MAE (Mean Absolute Error)",
    body: "Average absolute difference in runs between predicted and actual final score. An MAE of 18.15 runs means forecasts differed by 18.15 runs on average — not a guaranteed error interval.",
  },
  {
    term: "RMSE (Root Mean Squared Error)",
    body: "Square root of average squared errors in runs. Large misses carry extra weight, highlighting stability across collapses or sudden late surges.",
  },
  {
    term: "R² (Coefficient of Determination)",
    body: "Proportion of variance explained relative to predicting the mean. R² is NOT an accuracy percentage, and R² on remaining runs should not be compared directly with R² on final totals.",
  },
  {
    term: "Evaluated 2023–2025 Model vs Production Refit & 2026 Data Disclosure",
    body: "Feature selection and tuning used chronological 2023→2024 and 2023–2024→2025 validation folds while 2026 was held out. The frozen 2023–2025 pipeline was evaluated on 2026 (71 matches, 1,344 snapshots). The deployed artifact refits that same configuration on 2023–2026, and 2026 evaluation results have been inspected previously during model reporting.",
  },
];

export function PerformancePage() {
  const [evalApi, setEvalApi] = useState<EvaluationApiResponse | null>(null);
  const [scope, setScope] = useState<"test_2026" | "validation">("test_2026");

  useEffect(() => {
    let active = true;
    fetchEvaluation().then((data) => {
      if (active && data) setEvalApi(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const testMl = evalApi?.held_out_test_2026?.ml_model;
  const testBase = evalApi?.held_out_test_2026?.run_rate_baseline;
  const heldOutMae =
    typeof testMl?.mae === "number" ? testMl.mae : HELD_OUT_2026_RESULTS.mlModel.mae;
  const heldOutRmse =
    typeof testMl?.rmse === "number" ? testMl.rmse : HELD_OUT_2026_RESULTS.mlModel.rmse;
  const heldOutR2Rem =
    typeof testMl?.r2_remaining_runs === "number"
      ? testMl.r2_remaining_runs
      : HELD_OUT_2026_RESULTS.mlModel.r2Rem;
  const heldOutR2Tot =
    typeof testMl?.r2_final_score === "number"
      ? testMl.r2_final_score
      : HELD_OUT_2026_RESULTS.mlModel.r2Total;
  const baseMae =
    typeof testBase?.mae === "number" ? testBase.mae : HELD_OUT_2026_RESULTS.baseline.mae;
  const testMatches =
    evalApi?.held_out_test_2026?.test_dataset?.matches ?? HELD_OUT_2026_RESULTS.testMatches;
  const testRows =
    evalApi?.held_out_test_2026?.test_dataset?.rows ?? HELD_OUT_2026_RESULTS.testRows;
  const modelVersionLabel = evalApi?.model_version || HELD_OUT_2026_RESULTS.productionVersion;
  const improvement = baseMae - heldOutMae;

  const valRows: ValidationRow[] = (() => {
    const famMap = evalApi?.validation?.best_by_family;
    const baseEntry = evalApi?.validation?.baseline as Record<string, unknown> | undefined;
    const selectedFam = String(evalApi?.validation?.selected_pipeline?.model_family || "xgboost");
    if (!famMap || !baseEntry) return VALIDATION_RESULTS;
    const keys = ["xgboost", "linear_regression", "random_forest", "knn"];
    const mapped: ValidationRow[] = keys
      .filter((k) => famMap[k])
      .map((k) => {
        const item = famMap[k];
        const ho = (item.highlight_overs_mae as Record<string, number>) || {};
        return {
          family: FAMILY_LABELS[k] || k,
          stage: String(item.stage_name || "stage_2_curated_domain"),
          features: Number(item.feature_count || 14),
          meanMae: Number(item.mean_val_mae || 0),
          meanRmse: Number(item.mean_val_rmse || 0),
          r2Rem: Number(item.mean_val_r2_remaining_runs || 0),
          o6Mae: Number(ho["6"] || 0),
          o10Mae: Number(ho["10"] || 0),
          o15Mae: Number(ho["15"] || 0),
          o19Mae: Number(ho["19"] || 0),
          selected: k === selectedFam,
        };
      });
    const bHo = (baseEntry.highlight_overs_mae as Record<string, number>) || {};
    mapped.push({
      family: FAMILY_LABELS.run_rate_baseline,
      stage: "none",
      features: 0,
      meanMae: Number(baseEntry.mean_val_mae || 25.98),
      meanRmse: Number(baseEntry.mean_val_rmse || 37.61),
      r2Rem: Number(baseEntry.mean_val_r2_remaining_runs || 0.55),
      o6Mae: Number(bHo["6"] || 29.98),
      o10Mae: Number(bHo["10"] || 22.0),
      o15Mae: Number(bHo["15"] || 14.48),
      o19Mae: Number(bHo["19"] || 5.48),
    });
    return mapped.length > 0 ? mapped : VALIDATION_RESULTS;
  })();

  const selectedValRow = valRows.find((r) => r.selected) ?? valRows[0];
  const baseValRow = valRows.find((r) => r.stage === "none") ?? valRows[valRows.length - 1];

  const mlTestOverMap =
    (testMl?.mae_by_over as Record<string, number> | undefined) ??
    HELD_OUT_2026_RESULTS.mlModel.maeByOver;
  const baseTestOverMap =
    (testBase?.mae_by_over as Record<string, number> | undefined) ??
    HELD_OUT_2026_RESULTS.baseline.maeByOver;
  const valMlOverMap =
    (evalApi?.validation?.selected_pipeline?.mean_mae_by_over as Record<string, number> | undefined) ??
    VALIDATION_OVER_MAE;
  const valBaseOverMap =
    (evalApi?.validation?.baseline?.mean_mae_by_over as Record<string, number> | undefined) ??
    HELD_OUT_2026_RESULTS.baseline.maeByOver;

  const phaseRows = (() => {
    const pb = evalApi?.held_out_test_2026?.phase_breakdown;
    if (!pb) return Object.values(HELD_OUT_2026_RESULTS.phaseBreakdown);
    return [
      {
        label: "Powerplay (1–6)",
        rows: pb.powerplay_1_6?.rows ?? 426,
        mlMae: pb.powerplay_1_6?.ml_mae ?? 25.6,
        baselineMae: pb.powerplay_1_6?.baseline_mae ?? 47.68,
      },
      {
        label: "Middle (7–15)",
        rows: pb.middle_7_15?.rows ?? 639,
        mlMae: pb.middle_7_15?.ml_mae ?? 17.47,
        baselineMae: pb.middle_7_15?.baseline_mae ?? 22.02,
      },
      {
        label: "Death (16–19)",
        rows: pb.death_16_19?.rows ?? 279,
        mlMae: pb.death_16_19?.ml_mae ?? 8.35,
        baselineMae: pb.death_16_19?.baseline_mae ?? 8.85,
      },
    ];
  })();

  const activeMae = scope === "test_2026" ? heldOutMae : selectedValRow.meanMae;
  const activeBaseMae = scope === "test_2026" ? baseMae : baseValRow.meanMae;
  const activeImp = activeBaseMae - activeMae;
  const activeMatches = scope === "test_2026" ? testMatches : 142;
  const activePredictions = scope === "test_2026" ? testRows : 2682;

  return (
    <section className="editorial-page" aria-labelledby="performance-heading">
      <div className="container">
        <header className="editorial-page-head">
          <div>
            <span className="kicker-orange">Model report · {modelVersionLabel}</span>
            <h1 id="performance-heading">Model Performance</h1>
            <p className="text-muted-dark">
              Honest chronological evaluation comparing CricForecast against traditional run-rate
              projection. Lower MAE indicates closer score forecasts.
            </p>
          </div>

          <div className="light-toggle" role="group" aria-label="Evaluation scope">
            <button
              type="button"
              className={scope === "validation" ? "is-active" : ""}
              onClick={() => setScope("validation")}
            >
              Validation
            </button>
            <button
              type="button"
              className={scope === "test_2026" ? "is-active" : ""}
              onClick={() => setScope("test_2026")}
            >
              2026 Evaluation
            </button>
          </div>
        </header>

        {/* Full-Width Charcoal Stats Strip */}
        <div className="charcoal-perf-strip tabular-nums">
          <div>
            <span>
              {scope === "test_2026" ? "2026 Evaluation MAE" : "2-Fold Validation MAE"}
            </span>
            <strong className="perf-strip-orange">
              {activeMae.toFixed(2)} runs
            </strong>
          </div>
          <div>
            <span>Matches Evaluated</span>
            <strong>
              <AnimatedCounter value={activeMatches} />
            </strong>
          </div>
          <div>
            <span>Predictions</span>
            <strong>
              <AnimatedCounter value={activePredictions} />
            </strong>
          </div>
          <div>
            <span>RMSE / R² (Rem)</span>
            <strong className="perf-strip-sub">
              {scope === "test_2026"
                ? `${heldOutRmse.toFixed(2)} / ${heldOutR2Rem.toFixed(3)}`
                : `${selectedValRow.meanRmse.toFixed(2)} / ${selectedValRow.r2Rem.toFixed(3)}`}
            </strong>
          </div>
        </div>

        {/* "How close were the forecasts?" */}
        <section className="analytics-section-block" aria-labelledby="locked-test-heading">
          <div className="analytics-sec-head">
            <div>
              <h2 id="locked-test-heading">
                {scope === "test_2026"
                  ? "Locked 2026 Held-Out Test Results — How close were the forecasts?"
                  : "Chronological Validation — How close were the forecasts?"}
              </h2>
              <p className="text-muted-dark">
                {scope === "test_2026"
                  ? `CricForecast delivered ${heldOutMae.toFixed(2)} runs MAE vs ${baseMae.toFixed(2)} runs for the run-rate baseline (R² Final Total ${heldOutR2Tot.toFixed(3)}).`
                  : `Mean across 2023→2024 and 2023–2024→2025 folds before evaluating 2026.`}
              </p>
            </div>
            <span className="improvement-callout tabular-nums">
              {activeImp.toFixed(2)} runs lower average error
            </span>
          </div>

          <HorizontalComparisonChart
            title="CricForecast vs Run-rate baseline MAE"
            items={[
              {
                label: "CricForecast (XGBoost Hybrid)",
                subtitle: "Curated Historical Features (14)",
                value: activeMae,
                selected: true,
              },
              {
                label: "Run-rate baseline",
                subtitle: "Simple CRR × 20 formula",
                value: activeBaseMae,
                color: "#525252",
              },
            ]}
          />

          <div className="phase-rate-grid tabular-nums phase-spacing-top">
            {phaseRows.map((ph) => (
              <div key={ph.label} className="phase-rate-item">
                <span>
                  {ph.label} ({ph.rows} snapshots)
                </span>
                <strong className="text-orange">{ph.mlMae.toFixed(2)} MAE</strong>
                <small>vs run-rate {ph.baselineMae.toFixed(2)} MAE</small>
              </div>
            ))}
          </div>
        </section>

        {/* Over-Wise Error Curve */}
        <section className="analytics-section-block" aria-labelledby="over-curve-heading">
          <div className="analytics-sec-head">
            <div>
              <h2 id="over-curve-heading">Over-wise prediction error (overs 1–19)</h2>
              <p className="text-muted-dark">
                Error narrows steadily as more overs are completed; the largest gains appear during
                Powerplay and Middle overs.
              </p>
            </div>
          </div>

          <OverCurveChart
            ariaLabel="Over-wise MAE across overs 1 to 19"
            series={[
              {
                label:
                  scope === "test_2026"
                    ? "CricForecast (2026 Evaluation MAE)"
                    : "CricForecast (Validation MAE)",
                color: "#FF6500",
                values: scope === "test_2026" ? mlTestOverMap : valMlOverMap,
              },
              {
                label: "Run-rate baseline (CRR × 20)",
                color: "#303030",
                dashed: true,
                values: scope === "test_2026" ? baseTestOverMap : valBaseOverMap,
              },
            ]}
          />
        </section>

        {/* Full Model Family Comparison Table */}
        <section className="analytics-section-block" aria-labelledby="families-heading">
          <h2 id="families-heading">Algorithm comparison (chronological validation)</h2>
          <HorizontalComparisonChart
            title="Validation MAE by model family"
            items={valRows.map((r) => ({
              label: r.family,
              subtitle: STAGE_LABELS[r.stage] ?? r.stage,
              value: r.meanMae,
              selected: r.selected,
              color: r.stage === "none" ? "#8A8A8A" : "#303030",
            }))}
          />

          <div className="light-table-scroll">
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Model Family</th>
                  <th>Feature Set</th>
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
              <tbody className="tabular-nums">
                {valRows.map((r) => (
                  <tr key={r.family} className={r.selected ? "tr-selected-light" : ""}>
                    <td>
                      <strong>{r.family}</strong> {r.selected ? "(Selected)" : ""}
                    </td>
                    <td>{STAGE_LABELS[r.stage] ?? r.stage}</td>
                    <td>{r.features}</td>
                    <td><strong>{r.meanMae.toFixed(2)}</strong></td>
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
          <p className="text-muted-dark comp-caption tabular-nums">
            2026 headline summary: {heldOutMae.toFixed(2)} runs MAE vs {baseMae.toFixed(2)} runs
            baseline ({improvement.toFixed(2)} runs lower error).
          </p>
        </section>

        {/* Expandable Metric Definitions & Methodology */}
        <section className="analytics-section-block" aria-labelledby="defs-heading">
          <h2 id="defs-heading">Metric definitions &amp; methodology</h2>
          <div className="light-disclosures">
            {METRIC_DEFINITIONS.map((def, idx) => (
              <details key={def.term} className="light-disclosure" open={idx === 0}>
                <summary>
                  <span>{def.term}</span>
                  <ChevronDown size={16} className="disclosure-chevron" aria-hidden="true" />
                </summary>
                <p>{def.body}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
