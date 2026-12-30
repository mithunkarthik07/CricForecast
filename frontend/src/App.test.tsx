import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { requestPrediction } from "./api/client";

describe("CricForecast Frontend", () => {
  it("renders all five pages, redesigned sections, and footer attribution", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /Every over\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Demo forecast scoreboard/i })).toHaveTextContent(
      /RCB\s*vs\s*CSK/i
    );
    expect(screen.getAllByText(/Cricsheet/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Analytics" }));
    expect(screen.getByRole("heading", { name: /IPL Analytics Explorer/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search Player"), "V Kohli");
    expect(screen.getByText("Virat Kohli")).toBeInTheDocument();

    const teamToggleGroup = screen.getByRole("group", { name: /Team view mode/i });
    await user.click(within(teamToggleGroup).getByRole("button", { name: "Table" }));
    expect(screen.getAllByText("Royal Challengers Bengaluru").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Model Performance" }));
    expect(
      screen.getByRole("heading", { name: /Locked 2026 Held-Out Test Results/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/18\.15 runs/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Curated Historical Features/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByRole("heading", { name: /Behind CricForecast/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /github\.com\/mithunkarthik07\/CricForecast/i })).toBeInTheDocument();
  });

  it("supports match entry, prediction, stale warning, next-over update, and reset", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Predictor" }));
    expect(screen.getByTestId("prediction-empty")).toBeInTheDocument();
    expect(screen.getByTestId("timeline-empty")).toBeInTheDocument();
    expect(screen.getByText(/Manual Match/i)).toBeInTheDocument();

    // Automatic traditional projection appears before submission when match inputs are valid
    expect(screen.getByTestId("prediction-empty")).toHaveTextContent("200");

    // 1. Submit initial match entry at over 15 (150/3)
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));

    await waitFor(() => {
      expect(screen.getByTestId("prediction-results")).toBeInTheDocument();
    });
    expect(screen.getByTestId("run-rate-projection")).toHaveTextContent("200");
    expect(screen.getByTestId("projected-rem-rate")).toHaveTextContent(/RPO/i);
    expect(screen.getByTestId("chart-point-15")).toBeInTheDocument();
    expect(screen.queryByTestId("chart-point-16")).not.toBeInTheDocument();

    // 2. Individual per-batter search, selection, and stale warning check
    const searchA = screen.getByLabelText("Search Batter A");
    await user.type(searchA, "dhoni");
    expect(screen.getByText(/1 matching player/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Batter A"), "MS Dhoni");
    await user.click(screen.getByRole("button", { name: /Clear Batter A search/i }));

    const oversInput = screen.getByLabelText(/Overs Completed/i);
    await user.clear(oversInput);
    expect(oversInput).toHaveValue(null);
    await user.type(oversInput, "16");
    expect(oversInput).toHaveValue(16);
    expect(screen.getByText(/Match inputs modified/i)).toBeInTheDocument();

    const scoreInput = screen.getByLabelText(/Current Score/i);
    await user.clear(scoreInput);
    await user.type(scoreInput, "162");

    await user.selectOptions(screen.getByLabelText("Batter B"), "Unknown");
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));

    await waitFor(() => {
      expect(screen.getByTestId("chart-point-16")).toBeInTheDocument();
    });
    expect(screen.getByTestId("chart-point-15")).toBeInTheDocument();
    expect(screen.getByText(/Unknown batter slot uses prior league average fallback/i)).toBeInTheDocument();

    // 3. Reset match clears results and timeline
    await user.click(screen.getByRole("button", { name: /Reset Match/i }));
    expect(screen.getByTestId("prediction-empty")).toBeInTheDocument();
    expect(screen.getByTestId("timeline-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("chart-point-15")).not.toBeInTheDocument();
  });

  it("handles edge overs (1 & 19), 9 wickets lost, and validation errors", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Predictor" }));

    // Edge case 1: Over 1 (valid realistic over-1 batter balls)
    const oversInput = screen.getByLabelText(/Overs Completed/i);
    await user.clear(oversInput);
    await user.type(oversInput, "1");
    const scoreInput = screen.getByLabelText(/Current Score/i);
    await user.clear(scoreInput);
    await user.type(scoreInput, "8");
    const runsAInput = screen.getByLabelText("Batter A Runs");
    await user.clear(runsAInput);
    await user.type(runsAInput, "5");
    const ballsAInput = screen.getByLabelText("Batter A Balls");
    await user.clear(ballsAInput);
    await user.type(ballsAInput, "4");
    const runsBInput = screen.getByLabelText("Batter B Runs");
    await user.clear(runsBInput);
    await user.type(runsBInput, "3");
    const ballsBInput = screen.getByLabelText("Batter B Balls");
    await user.clear(ballsBInput);
    await user.type(ballsBInput, "2");
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));
    await waitFor(() => {
      expect(screen.getByTestId("chart-point-1")).toBeInTheDocument();
    });

    // Edge case 2: Over 19 & 9 wickets lost
    await user.clear(oversInput);
    await user.type(oversInput, "19");
    await user.clear(scoreInput);
    await user.type(scoreInput, "185");
    const wicketsInput = screen.getByLabelText(/Wickets Lost/i);
    await user.clear(wicketsInput);
    await user.type(wicketsInput, "9");
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));
    await waitFor(() => {
      expect(screen.getByTestId("chart-point-19")).toBeInTheDocument();
    });

    // Invalid inputs: identical teams, duplicate known batter & >120 balls
    await user.selectOptions(
      screen.getByLabelText("Bowling Team"),
      "Royal Challengers Bengaluru"
    );
    await user.selectOptions(screen.getByLabelText("Batter B"), "V Kohli");
    await user.clear(ballsAInput);
    await user.type(ballsAInput, "200");
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));

    expect(
      screen.getByText(/Batting and bowling teams must be different/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Batter A and Batter B cannot be the same known player/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Batter A balls cannot exceed 120 in a 20-over innings/i)
    ).toBeInTheDocument();
  });

  it("supports mobile hamburger navigation drawer", async () => {
    const user = userEvent.setup();
    render(<App />);

    const menuToggle = screen.getByRole("button", { name: /Open navigation menu/i });
    await user.click(menuToggle);

    const drawer = screen.getByRole("region", { name: /Mobile navigation/i });
    await user.click(within(drawer).getByRole("button", { name: "Analytics" }));
    expect(screen.getByRole("heading", { name: /IPL Analytics Explorer/i })).toBeInTheDocument();
  });

  it("preserves exact prediction API helper contract when backend is unavailable", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("Offline"));
    const res = await requestPrediction({
      batting_team: "Royal Challengers Bengaluru",
      bowling_team: "Chennai Super Kings",
      venue: "M. Chinnaswamy Stadium",
      overs_completed: 15,
      current_score: 150,
      wickets_lost: 3,
      batter_a: "V Kohli",
      runs_a: 78,
      balls_a: 45,
      batter_b: "Unknown",
      runs_b: 0,
      balls_b: 0,
    });
    expect(res.run_rate_projection).toBe(200);
    expect(res.predicted_final_score).toBeGreaterThanOrEqual(150);
    expect(res.fallback_warnings.length).toBeGreaterThan(0);
    fetchSpy.mockRestore();
  });
});
