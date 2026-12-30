import { DEFAULT_OPTIONS, UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { OptionsResponse, PredictionRequest, PredictionResponse } from "../types";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "";

export interface AnalyticsApiResponse {
  dataset_scope: string;
  row_count: number;
  match_count: number;
  distributions: Record<string, Record<string, number>>;
  top_correlations_all_overs: Record<string, number>;
  top_correlations_over_15: Record<string, number>;
  filtered_summary?: {
    batting_team?: string | null;
    venue?: string | null;
    matches: number;
    snapshots: number;
    avg_first_innings_score: number | null;
    data_available: boolean;
  } | null;
}

export interface EvaluationApiResponse {
  model_version: string;
  validation: {
    label: string;
    random_seed?: number;
    validation_folds?: Record<string, { train_matches: number; eval_matches: number; train_rows: number; eval_rows: number }>;
    baseline?: Record<string, unknown>;
    best_by_family?: Record<string, Record<string, unknown>>;
    selected_pipeline?: Record<string, unknown>;
  };
  held_out_test_2026: {
    label: string;
    train_dataset?: { matches: number; rows: number };
    test_dataset?: { matches: number; rows: number };
    ml_model?: Record<string, unknown>;
    run_rate_baseline?: Record<string, unknown>;
    mae_improvement_vs_baseline?: number;
    error_distribution?: Record<string, number>;
    phase_breakdown?: Record<string, { rows: number; ml_mae: number; baseline_mae: number }>;
  };
  production_refit: {
    label: string;
    manifest?: Record<string, unknown>;
  };
}

export function computeMockPrediction(input: PredictionRequest): PredictionResponse {
  const runRateProjection = (input.current_score * 20) / input.overs_completed;
  const oversLeft = 20 - input.overs_completed;
  const wicketsInHand = 10 - input.wickets_lost;
  const crr = input.current_score / input.overs_completed;

  // Context-aware mock estimator reflecting death-over acceleration & wickets in hand
  const phaseBoost = input.overs_completed >= 14 ? 1.18 : input.overs_completed >= 6 ? 1.08 : 1.02;
  const wicketFactor = 0.65 + 0.055 * wicketsInHand;
  const rawRemaining = Math.max(0, Math.round(crr * oversLeft * phaseBoost * wicketFactor));
  const predictedFinal = input.current_score + rawRemaining;

  const warnings: string[] = [];
  if (input.batter_a === UNKNOWN_BATTER_LABEL || input.batter_b === UNKNOWN_BATTER_LABEL) {
    warnings.push("Unknown batter slot uses prior league average fallback.");
  }

  return {
    predicted_remaining_runs: rawRemaining,
    predicted_final_score: predictedFinal,
    run_rate_projection: Number(runRateProjection.toFixed(1)),
    model_version: "cricforecast-xgb-v1.3.0 (mock)",
    fallback_warnings: warnings,
    source: "mock",
  };
}

export async function fetchOptions(): Promise<OptionsResponse> {
  if (!API_BASE_URL) {
    return DEFAULT_OPTIONS;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/options`);
    if (!res.ok) {
      return DEFAULT_OPTIONS;
    }
    return (await res.json()) as OptionsResponse;
  } catch {
    return DEFAULT_OPTIONS;
  }
}

export async function fetchAnalytics(team?: string, venue?: string): Promise<AnalyticsApiResponse | null> {
  if (!API_BASE_URL) {
    return null;
  }
  try {
    const params = new URLSearchParams();
    if (team && team !== "ALL") params.set("team", team);
    if (venue && venue !== "ALL") params.set("venue", venue);
    const query = params.toString() ? `?${params.toString()}` : "";
    const res = await fetch(`${API_BASE_URL}/analytics${query}`);
    if (!res.ok) return null;
    return (await res.json()) as AnalyticsApiResponse;
  } catch {
    return null;
  }
}

export async function fetchEvaluation(): Promise<EvaluationApiResponse | null> {
  if (!API_BASE_URL) {
    return null;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/evaluation`);
    if (!res.ok) return null;
    return (await res.json()) as EvaluationApiResponse;
  } catch {
    return null;
  }
}

export async function requestPrediction(input: PredictionRequest): Promise<PredictionResponse> {
  if (!API_BASE_URL) {
    return computeMockPrediction(input);
  }

  try {
    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const text = await res.text();
      try {
        const parsed = JSON.parse(text);
        if (parsed?.detail?.field_errors) {
          const msgs = Object.entries(parsed.detail.field_errors)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" ");
          throw new Error(msgs || parsed.detail.message || `API error (${res.status})`);
        }
        if (parsed?.detail?.message) {
          throw new Error(String(parsed.detail.message));
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== text && !text.startsWith("{")) {
          throw parseErr;
        }
        if (parseErr instanceof Error && text.startsWith("{") && parseErr.name !== "SyntaxError") {
          throw parseErr;
        }
      }
      throw new Error(text || `API error (${res.status})`);
    }
    const payload = (await res.json()) as Omit<PredictionResponse, "source">;
    return { ...payload, source: "api" };
  } catch (err) {
    if (err instanceof TypeError) {
      // Network error / backend not yet running -> use mock response
      return computeMockPrediction(input);
    }
    throw err;
  }
}
