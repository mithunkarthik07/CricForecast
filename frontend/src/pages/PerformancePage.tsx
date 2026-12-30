import { useEffect, useState } from "react";
import { Award, ShieldCheck } from "lucide-react";
import { EvaluationApiResponse, fetchEvaluation } from "../api/client";
import { AnimatedCounter } from "../components/AnimatedCounter";
import {
  HorizontalComparisonChart,
  OverCurveChart,
} from "../components/ComparisonChart";
import { MetricTooltip } from "../components/MetricTooltip";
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
  run_rate_baseline: "Run-Rate Baseline (CRR × 20)",
};

const STAGE_LABELS: Record<string, string> = {
  stage_2_curated_domain: "Curated 14 Domain Features",
  stage_1_match_state: "Match State (7 Features)",
  none: "No ML Features (Simple Run Rate)",
};

const METRIC_DEFINITIONS = [
  {
    term: "MAE (Mean Absolute Error)",
    body: "Average absolute difference in runs between predicted and actual final score. An MAE of 18.15 runs means predictions differed by 18.15 runs on average — not a guaranteed error bound.",
  },
  {
    term: "RMSE (Root Mean Squared Error)",
    body: "Square root of average squared errors in runs. Penalizes larger misses more heavily than MAE, helping reveal stability across collapses or surges.",
  },
  {
    term: "R² (Coefficient of Determination)",
    body: "Proportion of target variance explained by the model compared to predicting the mean. It is NOT an accuracy percentage, and R² on remaining runs vs final total should not be compared interchangeably.",
  },
  {
    term: "Chronological Validation vs 2026 Testing",
    body: "All tuning happened on 2023→2024 and 2023–2024→2025 folds while 2026 stayed sealed. The locked pipeline was evaluated once on 2026; the production refit uses 2023–2026 with zero held-out scores attributed to it.",
  },
];

export function PerformancePage() {
  const [evalApi, setEvalApi] = useState<EvaluationApiResponse | null>(null);
  const [curveScope, setCurveScope] = useState<"test_2026" | "validation">("test_2026");

  useEffect(() => {
    let active = true;
    fetchEvaluation().then((data) => {
      if (active && data) {
        setEvalApi(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Derive live or verified fallback figures without hardcoding discrepancies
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
  const heldOutHo = (testMl?.highlight_overs_mae as Record<string, number> | undefined) ?? {
    "6": HELD_OUT_2026_RESULTS.mlModel.o6Mae,
    "10": HELD_OUT_2026_RESULTS.mlModel.o10Mae,
    "15": HELD_OUT_2026_RESULTS.mlModel.o15Mae,
    "19": HELD_OUT_2026_RESULTS.mlModel.o19Mae,
  };
  const baseMae =
    typeof testBase?.mae === "number" ? testBase.mae : HELD_OUT_2026_RESULTS.baseline.mae;
  const baseRmse =
    typeof testBase?.rmse === "number" ? testBase.rmse : HELD_OUT_2026_RESULTS.baseline.rmse;
  const baseR2Total =
    typeof testBase?.r2_final_score === "number"
      ? testBase.r2_final_score
      : HELD_OUT_2026_RESULTS.baseline.r2Total;
  const testMatches =
    evalApi?.held_out_test_2026?.test_dataset?.matches ?? HELD_OUT_2026_RESULTS.testMatches;
  const testRows =
    evalApi?.held_out_test_2026?.test_dataset?.rows ?? HELD_OUT_2026_RESULTS.testRows;
  const modelVersionLabel =
    evalApi?.model_version
      ? `${evalApi.model_version} (locked 2023–2025 fit)`
      : HELD_OUT_2026_RESULTS.modelVersion;

  // Validation table from live /evaluation or fallback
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

  return (
    <section className="page-section" aria-labelledby="performance-heading">
      <div className="section-header">
        <div>
          <span className="eyebrow">Strict Chronological Verification</span>
          <h1 id="performance-heading">Model Performance &amp; Validation</h1>
          <p className="muted">
            Chronological validation results (2023–2025) are kept strictly separate from the locked
            2026 held-out test evaluation and the 2023–2026 production refit.
          </p>
        </div>
        <span className="badge-model">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>{modelVersionLabel}</span>
        </span>
      </div>

      {/* Section 1: Model Overview & Locked 2026 Results */}
      <article className="panel-surface">
        <div className="results-header">
          <div>
            <h2>Locked 2026 Held-Out Test Results</h2>
            <p className="muted">
              Evaluated once on {testMatches} eligible 2026 matches (
              {testRows.toLocaleString()} over-end snapshots) using the frozen 2023–2025 pipeline.
            </p>
          </div>
          <span className="selected-pill">
            <Award size={14} aria-hidden="true" />
            <span>Hybrid Ridge + XGBoost · 14 Features</span>
          </span>
        </div>

        <div className="kpi-grid tabular-nums">
          <div className="kpi-card highlight">
            <span className="kpi-label">
              XGBoost Held-Out MAE{" "}
              <MetricTooltip
                label="MAE"
                explanation="Average absolute difference in runs between predicted and actual final score on the sealed 2026 matches."
              />
            </span>
            <strong className="kpi-value text-lime">{heldOutMae.toFixed(2)} runs</strong>
            <span className="kpi-note">
              RMSE {heldOutRmse.toFixed(2)} · R² (Rem) {heldOutR2Rem.toFixed(3)} · R² (Total){" "}
              {heldOutR2Tot.toFixed(3)}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">
              2-Fold Validation MAE{" "}
              <MetricTooltip
                label="Chronological Validation"
                explanation="Mean MAE across 2023→2024 and 2023–2024→2025 folds before 2026 was touched."
              />
            </span>
            <strong className="kpi-value text-teal">
              <AnimatedCounter value={selectedValRow.meanMae} decimals={2} suffix=" runs" />
            </strong>
            <span className="kpi-note">
              RMSE {selectedValRow.meanRmse.toFixed(2)} · R² (Rem) {selectedValRow.r2Rem.toFixed(3)}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">
              Run-Rate Baseline MAE{" "}
              <MetricTooltip
                label="Traditional Projection"
                explanation="Simple current run rate × 20 formula evaluated on identical 2026 snapshots."
              />
            </span>
            <strong className="kpi-value text-lavender">{baseMae.toFixed(2)} runs</strong>
            <span className="kpi-note">
              RMSE {baseRmse.toFixed(2)} · R² (Total) {baseR2Total.toFixed(3)}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">2026 MAE by Key Overs</span>
            <strong className="kpi-value">
              O6: {Number(heldOutHo["6"]).toFixed(2)} · O15: {Number(heldOutHo["15"]).toFixed(2)}
            </strong>
            <span className="kpi-note">
              O10: {Number(heldOutHo["10"]).toFixed(2)} · O19: {Number(heldOutHo["19"]).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="phase-strip tabular-nums">
          {phaseRows.map((ph) => (
            <div key={ph.label} className="phase-compare-pill">
              <span className="phase-pill-title">
                {ph.label} ({ph.rows} rows)
              </span>
              <div className="phase-compare-vals">
                <strong className="text-lime">ML: {ph.mlMae.toFixed(2)} MAE</strong>
                <span className="muted">vs CRR {ph.baselineMae.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </article>

      {/* Section 2: Algorithm Comparison */}
      <article className="panel-surface">
        <div className="card-head">
          <div>
            <h2>Chronological Validation Comparison (2023→2024 &amp; 2023–2024→2025)</h2>
            <p className="muted">
              Every model family selected the 14 curated domain features on validation folds.
            </p>
          </div>
        </div>

        <HorizontalComparisonChart
          title="Validation MAE Comparison Across Model Families"
          items={valRows.map((r) => ({
            label: r.family,
            subtitle: STAGE_LABELS[r.stage] ?? r.stage,
            value: r.meanMae,
            selected: r.selected,
            color: r.stage === "none" ? "#A78BFA" : "#00D4AA",
          }))}
        />

        <div className="table-scroll sticky-table-wrap">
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
            <tbody className="tabular-nums">
              {valRows.map((r) => (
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

      {/* Section 3: Over-Wise Model Performance */}
      <article className="panel-surface">
        <div className="card-head">
          <div>
            <h2>Over-Wise Prediction Error (Overs 1–19)</h2>
            <p className="muted">
              Hover or focus any completed over to inspect MAE convergence toward over 19.
            </p>
          </div>
          <div className="segmented-toggle" role="group" aria-label="Evaluation scope">
            <button
              type="button"
              className={`seg-btn ${curveScope === "test_2026" ? "is-active" : ""}`}
              onClick={() => setCurveScope("test_2026")}
            >
              2026 Held-Out Test
            </button>
            <button
              type="button"
              className={`seg-btn ${curveScope === "validation" ? "is-active" : ""}`}
              onClick={() => setCurveScope("validation")}
            >
              2023–2025 Validation
            </button>
          </div>
        </div>

        <OverCurveChart
          ariaLabel="Over-wise MAE across overs 1 to 19"
          series={[
            {
              label:
                curveScope === "test_2026"
                  ? "XGBoost (Locked 2026 Held-Out MAE)"
                  : "XGBoost (2-Fold Validation MAE)",
              color: "#C5FF35",
              values: curveScope === "test_2026" ? mlTestOverMap : valMlOverMap,
            },
            {
              label: "Run-Rate Baseline (CRR × 20)",
              color: "#A78BFA",
              dashed: true,
              values: curveScope === "test_2026" ? baseTestOverMap : valBaseOverMap,
            },
          ]}
        />
      </article>

      {/* Section 4: Metric Explanations */}
      <article className="panel-surface">
        <h2>Metric Definitions &amp; Interpretation</h2>
        <div className="metric-defs-grid">
          {METRIC_DEFINITIONS.map((def) => (
            <div key={def.term} className="metric-def-card">
              <h3>{def.term}</h3>
              <p className="muted">{def.body}</p>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
