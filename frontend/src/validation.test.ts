import { describe, expect, it } from "vitest";
import { UNKNOWN_BATTER_LABEL } from "./data/mockData";
import { PredictionRequest } from "./types";
import { maxBallsForOvers, validatePredictionRequest } from "./validation";

const VALID_REQUEST: PredictionRequest = {
  batting_team: "Royal Challengers Bengaluru",
  bowling_team: "Chennai Super Kings",
  venue: "M. Chinnaswamy Stadium",
  overs_completed: 15,
  current_score: 150,
  wickets_lost: 3,
  batter_a: "V Kohli",
  runs_a: 78,
  balls_a: 45,
  batter_b: "TH David",
  runs_b: 24,
  balls_b: 12,
};

describe("validation helpers", () => {
  it("computes realistic max balls per batter across overs 1-19", () => {
    expect(maxBallsForOvers(1)).toBe(12);
    expect(maxBallsForOvers(15)).toBe(96);
    expect(maxBallsForOvers(19)).toBe(120);
    expect(maxBallsForOvers(0)).toBe(120);
    expect(maxBallsForOvers(20)).toBe(120);
  });

  it("accepts a valid match-state request and dual unknown batters", () => {
    expect(validatePredictionRequest(VALID_REQUEST)).toEqual({});
    expect(
      validatePredictionRequest({
        ...VALID_REQUEST,
        batter_a: UNKNOWN_BATTER_LABEL,
        runs_a: 0,
        balls_a: 0,
        batter_b: UNKNOWN_BATTER_LABEL,
        runs_b: 0,
        balls_b: 0,
      })
    ).toEqual({});
  });

  it("flags identical teams, duplicate known batters, and out-of-range overs/wickets", () => {
    const errors = validatePredictionRequest({
      ...VALID_REQUEST,
      bowling_team: VALID_REQUEST.batting_team,
      overs_completed: 20,
      wickets_lost: 10,
      batter_b: VALID_REQUEST.batter_a,
    });

    expect(errors.bowling_team).toMatch(/must be different/i);
    expect(errors.overs_completed).toMatch(/between 1 and 19/i);
    expect(errors.wickets_lost).toMatch(/between 0 and 9/i);
    expect(errors.batter_b).toMatch(/cannot be the same known player/i);
  });

  it("flags negative stats and impossible individual or combined ball counts", () => {
    const negativeErrors = validatePredictionRequest({
      ...VALID_REQUEST,
      current_score: -5,
      runs_a: -1,
      balls_a: -2,
      runs_b: -3,
      balls_b: -4,
    });
    expect(negativeErrors.current_score).toBeDefined();
    expect(negativeErrors.runs_a).toBeDefined();
    expect(negativeErrors.balls_a).toBeDefined();
    expect(negativeErrors.runs_b).toBeDefined();
    expect(negativeErrors.balls_b).toBeDefined();

    const overCapErrors = validatePredictionRequest({
      ...VALID_REQUEST,
      overs_completed: 5,
      balls_a: 30,
      balls_b: 20,
    });
    expect(overCapErrors.balls_b).toMatch(/Combined Batter A \+ Batter B balls/i);
  });
});
