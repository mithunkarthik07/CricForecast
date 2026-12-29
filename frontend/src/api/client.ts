import { DEFAULT_OPTIONS, UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { OptionsResponse, PredictionRequest, PredictionResponse } from "../types";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "";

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
    model_version: "cricforecast-xgb-v1.1.0 (mock)",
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
