import { DEFAULT_OPTIONS, UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { OptionsResponse, PredictionRequest, PredictionResponse } from "../types";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "";

export function computeMockPrediction(input: PredictionRequest): PredictionResponse {
  const runRateProjection = (input.current_score * 20) / input.overs_completed;
  const oversLeft = 20 - input.overs_completed;
  const wicketsInHand = 10 - input.wickets_lost;
  const recentWindow = Math.min(input.overs_completed, 5);
  const recentRate = input.last_5_runs / recentWindow;
  const crr = input.current_score / input.overs_completed;

  // Context-aware mock estimator reflecting death-over acceleration & wickets in hand
  const phaseBoost = input.overs_completed >= 14 ? 1.18 : input.overs_completed >= 6 ? 1.08 : 1.02;
  const wicketFactor = 0.65 + 0.055 * wicketsInHand;
  const blendedRate = 0.55 * crr + 0.45 * recentRate;
  const rawRemaining = Math.max(0, Math.round(blendedRate * oversLeft * phaseBoost * wicketFactor));
  const predictedFinal = input.current_score + rawRemaining;

  const warnings: string[] = [];
  if (input.batter_a === UNKNOWN_BATTER_LABEL || input.batter_b === UNKNOWN_BATTER_LABEL) {
    warnings.push("Unknown batter slot uses prior league average fallback.");
  }

  return {
    predicted_remaining_runs: rawRemaining,
    predicted_final_score: predictedFinal,
    run_rate_projection: Number(runRateProjection.toFixed(1)),
    model_version: "cricforecast-xgb-v1.0.0 (mock)",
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
      const detail = await res.text();
      throw new Error(detail || `API error (${res.status})`);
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
