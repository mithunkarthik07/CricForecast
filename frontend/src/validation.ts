import { UNKNOWN_BATTER_LABEL } from "./data/mockData";
import { PredictionRequest, ValidationErrors } from "./types";

export function validatePredictionRequest(input: PredictionRequest): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.batting_team.trim()) {
    errors.batting_team = "Select a batting team.";
  }
  if (!input.bowling_team.trim()) {
    errors.bowling_team = "Select a bowling team.";
  } else if (input.batting_team && input.batting_team === input.bowling_team) {
    errors.bowling_team = "Batting and bowling teams must be different.";
  }

  if (!input.venue.trim()) {
    errors.venue = "Select a match venue.";
  }

  if (!Number.isInteger(input.overs_completed) || input.overs_completed < 1 || input.overs_completed > 19) {
    errors.overs_completed = "Completed overs must be an integer between 1 and 19.";
  }

  if (!Number.isFinite(input.current_score) || input.current_score < 0) {
    errors.current_score = "Current score cannot be negative.";
  }

  if (!Number.isInteger(input.wickets_lost) || input.wickets_lost < 0 || input.wickets_lost > 9) {
    errors.wickets_lost = "Wickets lost must be between 0 and 9 (10 ends the innings).";
  }

  if (
    input.batter_a !== UNKNOWN_BATTER_LABEL &&
    input.batter_b !== UNKNOWN_BATTER_LABEL &&
    input.batter_a === input.batter_b
  ) {
    errors.batter_b = "Batter A and Batter B cannot be the same known player.";
  }

  if (!Number.isFinite(input.runs_a) || input.runs_a < 0) {
    errors.runs_a = "Batter A runs cannot be negative.";
  }
  if (!Number.isFinite(input.balls_a) || input.balls_a < 0) {
    errors.balls_a = "Batter A balls cannot be negative.";
  }
  if (!Number.isFinite(input.runs_b) || input.runs_b < 0) {
    errors.runs_b = "Batter B runs cannot be negative.";
  }
  if (!Number.isFinite(input.balls_b) || input.balls_b < 0) {
    errors.balls_b = "Batter B balls cannot be negative.";
  }

  if (!Number.isFinite(input.last_5_runs) || input.last_5_runs < 0) {
    errors.last_5_runs = "Last 5 overs runs cannot be negative.";
  } else if (input.last_5_runs > input.current_score) {
    errors.last_5_runs = "Last 5 overs runs cannot exceed current score.";
  }

  if (!Number.isInteger(input.last_5_wickets) || input.last_5_wickets < 0) {
    errors.last_5_wickets = "Last 5 overs wickets cannot be negative.";
  } else if (input.last_5_wickets > input.wickets_lost) {
    errors.last_5_wickets = "Last 5 overs wickets cannot exceed total wickets lost.";
  }

  return errors;
}
