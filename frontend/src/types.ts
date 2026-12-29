export type PageId = "home" | "predictor" | "analytics" | "performance" | "about";

export interface PredictionRequest {
  batting_team: string;
  bowling_team: string;
  venue: string;
  overs_completed: number;
  current_score: number;
  wickets_lost: number;
  batter_a: string;
  runs_a: number;
  balls_a: number;
  batter_b: string;
  runs_b: number;
  balls_b: number;
  last_5_runs: number;
  last_5_wickets: number;
}

export interface PredictionResponse {
  predicted_remaining_runs: number;
  predicted_final_score: number;
  run_rate_projection: number;
  model_version: string;
  fallback_warnings: string[];
  source: "api" | "mock";
}

export interface OptionsResponse {
  teams: string[];
  venues: string[];
  players: string[];
}

export interface TimelinePoint {
  overs_completed: number;
  current_score: number;
  wickets_lost: number;
  predicted_final_score: number;
  run_rate_projection: number;
}

export type ValidationErrors = Partial<Record<keyof PredictionRequest | "form", string>>;
