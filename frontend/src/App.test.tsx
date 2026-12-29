import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("CricForecast Frontend", () => {
  it("renders all five pages and footer attribution", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /Context-aware score projections/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Cricsheet/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Analytics" }));
    expect(screen.getByRole("heading", { name: /IPL Analytics Explorer/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search Player"), "Kohli");
    expect(screen.getByText("Virat Kohli")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Model Performance" }));
    expect(
      screen.getByRole("heading", { name: /Locked 2026 Held-Out Test Results/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/18\.45 runs/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByRole("heading", { name: /About CricForecast/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /github\.com\/mithunkarthik07\/CricForecast/i })).toBeInTheDocument();
  });

  it("supports match entry, prediction, next-over update, and reset", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Predictor" }));
    expect(screen.getByTestId("prediction-empty")).toBeInTheDocument();
    expect(screen.getByTestId("timeline-empty")).toBeInTheDocument();

    // 1. Submit initial match entry at over 15 (150/3)
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));

    await waitFor(() => {
      expect(screen.getByTestId("prediction-results")).toBeInTheDocument();
    });
    expect(screen.getByTestId("run-rate-projection")).toHaveTextContent("200");
    expect(screen.getByTestId("chart-point-15")).toBeInTheDocument();
    expect(screen.queryByTestId("chart-point-16")).not.toBeInTheDocument();

    // 2. Update to next over (over 16, score 162) and select Unknown batter
    const oversInput = screen.getByLabelText(/Overs Completed/i);
    await user.clear(oversInput);
    await user.type(oversInput, "16");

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

  it("validates identical teams before submitting", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Predictor" }));
    await user.selectOptions(
      screen.getByLabelText("Bowling Team"),
      "Royal Challengers Bengaluru"
    );
    await user.click(screen.getByRole("button", { name: /Predict Final Score/i }));

    expect(
      screen.getByText(/Batting and bowling teams must be different/i)
    ).toBeInTheDocument();
  });
});
