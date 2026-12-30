import { describe, expect, it } from "vitest";
import {
  formatPlayerOptionLabel,
  getPlayerFullName,
  matchesPlayerQuery,
} from "./players";

describe("player alias resolution and search", () => {
  it("resolves verified canonical Cricsheet IDs to full names and option labels", () => {
    expect(getPlayerFullName("V Kohli")).toBe("Virat Kohli");
    expect(getPlayerFullName("RD Gaikwad")).toBe("Ruturaj Gaikwad");
    expect(getPlayerFullName("Shubman Gill")).toBe("Shubman Gill");
    expect(getPlayerFullName("Unlisted Player")).toBe("Unlisted Player");

    expect(formatPlayerOptionLabel("V Kohli")).toBe("Virat Kohli (V Kohli)");
    expect(formatPlayerOptionLabel("Shubman Gill")).toBe("Shubman Gill");
  });

  it("matches full names, abbreviations, surnames, aliases, and comma-separated terms", () => {
    expect(matchesPlayerQuery("V Kohli", "Virat Kohli")).toBe(true);
    expect(matchesPlayerQuery("V Kohli", "V. Kohli")).toBe(true);
    expect(matchesPlayerQuery("V Kohli", "kohli")).toBe(true);
    expect(matchesPlayerQuery("SA Yadav", "SKY")).toBe(true);
    expect(matchesPlayerQuery("MS Dhoni", "dhoni, gill")).toBe(true);
    expect(matchesPlayerQuery("RD Gaikwad", "Ruturaj")).toBe(true);
    expect(matchesPlayerQuery("V Kohli", "Bumrah")).toBe(false);
    expect(matchesPlayerQuery("V Kohli", "   ")).toBe(true);
  });
});
