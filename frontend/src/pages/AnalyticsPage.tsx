import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpDown, RotateCcw, Search } from "lucide-react";
import { AnalyticsApiResponse, fetchAnalytics } from "../api/client";
import { AnalyticsTabId } from "../App";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { TeamBadge } from "../components/TeamBadge";
import {
  HELD_OUT_2026_RESULTS,
  PHASE_RUN_RATES,
  PLAYER_ANALYTICS,
  SEASON_SCORING_TRENDS,
  TEAM_ANALYTICS,
  VENUE_ANALYTICS,
  WICKET_REMAINING_OVER15,
} from "../data/mockData";
import { matchesPlayerQuery } from "../data/players";
import { formatShortVenue, getTeamIdentity } from "../data/teams";
import { PredictorTransferState } from "./PredictorPage";

type ViewMode = "chart" | "table";
type SortDir = "asc" | "desc";

const TABS: { id: AnalyticsTabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "teams", label: "Teams" },
  { id: "venues", label: "Venues" },
  { id: "batters", label: "Batters" },
  { id: "bowling", label: "Bowling" },
  { id: "situations", label: "Match Situations" },
];

interface AnalyticsPageProps {
  initialTab?: AnalyticsTabId;
  onTryInPredictor?: (preset: PredictorTransferState) => void;
}

export function AnalyticsPage({ initialTab = "overview", onTryInPredictor }: AnalyticsPageProps) {
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>(initialTab);
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [playerQuery, setPlayerQuery] = useState("");
  const [teamView, setTeamView] = useState<ViewMode>("chart");
  const [venueView, setVenueView] = useState<ViewMode>("chart");
  const [selectedWicket, setSelectedWicket] = useState<number>(3);
  const [apiAnalytics, setApiAnalytics] = useState<AnalyticsApiResponse | null>(null);

  const [teamSort, setTeamSort] = useState<{
    key: "team" | "matches" | "avgFirstInnings" | "avgDeathRuns";
    dir: SortDir;
  }>({ key: "avgFirstInnings", dir: "desc" });
  const [venueSort, setVenueSort] = useState<{
    key: "venue" | "matches" | "avgFirstInnings" | "highScore";
    dir: SortDir;
  }>({ key: "avgFirstInnings", dir: "desc" });
  const [playerSort, setPlayerSort] = useState<{
    key: "player" | "innings" | "avgStrikeRate";
    dir: SortDir;
  }>({ key: "avgStrikeRate", dir: "desc" });

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    fetchAnalytics(teamFilter, venueFilter).then((data) => {
      if (active && data) setApiAnalytics(data);
    });
    return () => {
      active = false;
    };
  }, [teamFilter, venueFilter]);

  const filteredTeams = useMemo(() => {
    const base =
      teamFilter === "ALL" ? TEAM_ANALYTICS : TEAM_ANALYTICS.filter((t) => t.team === teamFilter);
    return [...base].sort((a, b) => {
      const mul = teamSort.dir === "asc" ? 1 : -1;
      return teamSort.key === "team"
        ? a.team.localeCompare(b.team) * mul
        : (a[teamSort.key] - b[teamSort.key]) * mul;
    });
  }, [teamFilter, teamSort]);

  const filteredVenues = useMemo(() => {
    const base =
      venueFilter === "ALL"
        ? VENUE_ANALYTICS
        : VENUE_ANALYTICS.filter((v) => v.venue === venueFilter);
    return [...base].sort((a, b) => {
      const mul = venueSort.dir === "asc" ? 1 : -1;
      return venueSort.key === "venue"
        ? a.venue.localeCompare(b.venue) * mul
        : (a[venueSort.key] - b[venueSort.key]) * mul;
    });
  }, [venueFilter, venueSort]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim();
    const base = q
      ? PLAYER_ANALYTICS.filter((p) => matchesPlayerQuery(p.canonicalId, q, [p.player]))
      : PLAYER_ANALYTICS;
    return [...base].sort((a, b) => {
      const mul = playerSort.dir === "asc" ? 1 : -1;
      return playerSort.key === "player"
        ? a.player.localeCompare(b.player) * mul
        : (a[playerSort.key] - b[playerSort.key]) * mul;
    });
  }, [playerQuery, playerSort]);

  const toggleSort = <T extends string>(
    current: { key: T; dir: SortDir },
    key: T,
    setter: (next: { key: T; dir: SortDir }) => void
  ) => {
    setter(current.key === key ? { key, dir: current.dir === "desc" ? "asc" : "desc" } : { key, dir: "desc" });
  };

  const hasFilters = teamFilter !== "ALL" || venueFilter !== "ALL" || playerQuery.trim() !== "";
  const matchCount = apiAnalytics?.match_count || HELD_OUT_2026_RESULTS.devMatches;
  const rowCount = apiAnalytics?.row_count || HELD_OUT_2026_RESULTS.devRows;
  const meanCrr = apiAnalytics?.distributions?.current_run_rate?.mean ?? 8.78;
  const meanRem = apiAnalytics?.distributions?.remaining_runs?.mean ?? 99.2;

  const maxTeamAvg = Math.max(...TEAM_ANALYTICS.map((t) => t.avgFirstInnings));
  const maxVenueAvg = Math.max(...VENUE_ANALYTICS.map((v) => v.avgFirstInnings));
  const maxWicketRem = Math.max(...WICKET_REMAINING_OVER15.map((w) => w.meanRemainingRunsAfter15));
  const selectedWicketRow =
    WICKET_REMAINING_OVER15.find((w) => w.wicketsLost === selectedWicket) ??
    WICKET_REMAINING_OVER15[2];

  const showSeasonAndPhases = activeTab === "overview" || activeTab === "bowling";
  const showSituations = activeTab === "overview" || activeTab === "situations" || activeTab === "bowling";
  const showTeams = activeTab === "overview" || activeTab === "teams";
  const showVenues = activeTab === "overview" || activeTab === "venues";
  const showBatters = activeTab === "overview" || activeTab === "batters";

  return (
    <section className="editorial-page" aria-labelledby="analytics-heading">
      <div className="container">
        <header className="editorial-page-head">
          <div>
            <span className="kicker-orange">Development dataset · IPL 2023–2025</span>
            <h1 id="analytics-heading">IPL Analytics Explorer</h1>
            <p className="text-muted-dark">
              Historical first-innings patterns across seasons, franchises, grounds, wickets lost,
              and verified high-volume batters.
            </p>
          </div>
          {onTryInPredictor && (
            <button
              type="button"
              className="btn-dark-inline"
              onClick={() =>
                onTryInPredictor({
                  ...(teamFilter !== "ALL" ? { batting_team: teamFilter } : {}),
                  ...(venueFilter !== "ALL" ? { venue: venueFilter } : {}),
                })
              }
            >
              <span>Try in Predictor</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </header>

        {/* Horizontal Analytics Navigation Tabs */}
        <div className="analytics-tabs" role="tablist" aria-label="Analytics sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`analytics-tab-btn ${activeTab === t.id ? "is-active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* KPI Summary Strip */}
        <div className="light-kpi-strip tabular-nums">
          <div>
            <span>Development matches</span>
            <strong className="text-orange">
              <AnimatedCounter value={matchCount} />
            </strong>
          </div>
          <div>
            <span>Over-end snapshots</span>
            <strong>
              <AnimatedCounter value={rowCount} />
            </strong>
          </div>
          <div>
            <span>Mean run rate</span>
            <strong>
              <AnimatedCounter value={meanCrr} decimals={2} suffix=" RPO" />
            </strong>
          </div>
          <div>
            <span>Mean remaining runs</span>
            <strong>
              <AnimatedCounter value={meanRem} decimals={1} />
            </strong>
          </div>
        </div>

        {/* Compact Horizontal Filter Toolbar */}
        <div className="light-filter-bar" role="region" aria-label="Analytics filters">
          <div className="field-light">
            <label htmlFor="filter-team">Filter Team</label>
            <select
              id="filter-team"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
            >
              <option value="ALL">All Teams</option>
              {TEAM_ANALYTICS.map((t) => (
                <option key={t.team} value={t.team}>
                  {t.team}
                </option>
              ))}
            </select>
          </div>

          <div className="field-light">
            <label htmlFor="filter-venue">Filter Venue</label>
            <select
              id="filter-venue"
              value={venueFilter}
              onChange={(e) => setVenueFilter(e.target.value)}
            >
              <option value="ALL">All Venues</option>
              {VENUE_ANALYTICS.map((v) => (
                <option key={v.venue} value={v.venue}>
                  {v.venue}
                </option>
              ))}
            </select>
          </div>

          <div className="field-light">
            <label htmlFor="filter-player">Search Player</label>
            <div className="search-input-light">
              <Search size={14} aria-hidden="true" />
              <input
                id="filter-player"
                type="search"
                placeholder="Virat Kohli, V Kohli, Kohli..."
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              className="btn-reset-light align-end"
              onClick={() => {
                setTeamFilter("ALL");
                setVenueFilter("ALL");
                setPlayerQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {apiAnalytics?.filtered_summary && (teamFilter !== "ALL" || venueFilter !== "ALL") && (
          <div className="charcoal-insight-strip tabular-nums" role="status">
            <strong>Active slice ({apiAnalytics.filtered_summary.matches} matches):</strong>{" "}
            {apiAnalytics.filtered_summary.snapshots} snapshots · Mean first-innings total{" "}
            <strong className="text-orange">
              {apiAnalytics.filtered_summary.avg_first_innings_score !== null
                ? `${apiAnalytics.filtered_summary.avg_first_innings_score.toFixed(1)} runs`
                : "N/A"}
            </strong>
          </div>
        )}

        {/* Match Situations: "What happens after over 15?" */}
        {showSituations && (
          <section className="analytics-section-block" aria-labelledby="over15-heading">
            <div className="analytics-sec-head">
              <div>
                <h2 id="over15-heading">What happens after over 15?</h2>
                <p className="text-muted-dark">
                  Click or focus any bar to inspect average remaining runs in overs 16–20 by wickets
                  lost at over 15.
                </p>
              </div>
            </div>

            <div className="over15-bars tabular-nums" role="region" aria-label="Remaining runs by wickets lost">
              {WICKET_REMAINING_OVER15.map((w) => {
                const pct = Math.max(10, (w.meanRemainingRunsAfter15 / maxWicketRem) * 100);
                const selected = selectedWicket === w.wicketsLost;
                return (
                  <button
                    key={w.wicketsLost}
                    type="button"
                    className={`over15-bar-col ${selected ? "is-selected" : ""}`}
                    onClick={() => setSelectedWicket(w.wicketsLost)}
                    onMouseEnter={() => setSelectedWicket(w.wicketsLost)}
                    onFocus={() => setSelectedWicket(w.wicketsLost)}
                  >
                    <span className="over15-val">{w.meanRemainingRunsAfter15.toFixed(0)}</span>
                    <div className="over15-track">
                      <div className="over15-fill" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="over15-lbl">{w.wicketsLost}w</span>
                  </button>
                );
              })}
            </div>

            <div className="charcoal-insight-strip tabular-nums" role="status">
              <strong className="text-orange">
                {selectedWicketRow.wicketsLost} wicket
                {selectedWicketRow.wicketsLost === 1 ? "" : "s"} lost at over 15:
              </strong>{" "}
              Teams add an average of{" "}
              <strong>{selectedWicketRow.meanRemainingRunsAfter15.toFixed(1)} runs</strong> across
              overs 16–20 ({selectedWicketRow.matches} historical innings in 2023–2025).
            </div>
          </section>
        )}

        {/* Season Scoring & Phase Rates (Bowling Containment Note) */}
        {showSeasonAndPhases && (
          <section className="analytics-section-block" aria-labelledby="season-heading">
            <div className="analytics-sec-head">
              <div>
                <h2 id="season-heading">Season &amp; phase scoring trends</h2>
                <p className="text-muted-dark">
                  {activeTab === "bowling"
                    ? "Individual bowler tables are not exported by the current API; phase run rates show aggregate bowling containment across 2023–2025."
                    : "Average first-innings totals across 2023–2025 and cumulative scoring pace by innings phase."}
                </p>
              </div>
            </div>

            <div className="light-split-2">
              <div className="light-bar-list tabular-nums">
                {SEASON_SCORING_TRENDS.map((s) => (
                  <div key={s.season} className="light-bar-row">
                    <div>
                      <strong>IPL {s.season}</strong>
                      <small>
                        {s.matches} matches · High {s.maxFinalScore}
                      </small>
                    </div>
                    <div className="light-track">
                      <div
                        className="light-fill"
                        style={{
                          width: `${(s.meanFinalScore / 210) * 100}%`,
                          backgroundColor: s.season === "2025" ? "#FF6500" : "#191919",
                        }}
                      />
                    </div>
                    <strong>{s.meanFinalScore.toFixed(1)}</strong>
                  </div>
                ))}
              </div>

              <div className="phase-rate-grid tabular-nums">
                {PHASE_RUN_RATES.map((ph) => (
                  <div key={ph.phase} className="phase-rate-item">
                    <span>{ph.phase}</span>
                    <strong className="text-orange">{ph.runRate.toFixed(2)} RPO</strong>
                    <small>{ph.shareNote}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Teams Section */}
        {showTeams && (
          <section className="analytics-section-block" aria-labelledby="teams-heading">
            <div className="analytics-sec-head">
              <div>
                <h2 id="teams-heading">Team first-innings averages</h2>
                <p className="text-muted-dark">{filteredTeams.length} franchises shown</p>
              </div>
              <div className="light-toggle" role="group" aria-label="Team view mode">
                <button
                  type="button"
                  className={teamView === "chart" ? "is-active" : ""}
                  onClick={() => setTeamView("chart")}
                >
                  Chart
                </button>
                <button
                  type="button"
                  className={teamView === "table" ? "is-active" : ""}
                  onClick={() => setTeamView("table")}
                >
                  Table
                </button>
              </div>
            </div>

            {teamView === "chart" ? (
              <div className="light-bar-list tabular-nums">
                {filteredTeams.map((t) => {
                  const id = getTeamIdentity(t.team);
                  return (
                    <div
                      key={t.team}
                      className="light-bar-row-wide"
                      title={`${t.matches} matches · Death overs avg ${t.avgDeathRuns.toFixed(1)}`}
                    >
                      <span className="team-row-label">
                        <TeamBadge team={t.team} size="sm" />
                        <span>{t.team}</span>
                      </span>
                      <div className="light-track">
                        <div
                          className="light-fill"
                          style={{
                            width: `${(t.avgFirstInnings / maxTeamAvg) * 100}%`,
                            backgroundColor: id.color,
                          }}
                        />
                      </div>
                      <strong>{t.avgFirstInnings.toFixed(1)}</strong>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="light-table-scroll">
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>
                        <button type="button" onClick={() => toggleSort(teamSort, "team", setTeamSort)}>
                          Team <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button type="button" onClick={() => toggleSort(teamSort, "matches", setTeamSort)}>
                          Matches <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button
                          type="button"
                          onClick={() => toggleSort(teamSort, "avgFirstInnings", setTeamSort)}
                        >
                          Avg Total <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button
                          type="button"
                          onClick={() => toggleSort(teamSort, "avgDeathRuns", setTeamSort)}
                        >
                          Overs 16–20 <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {filteredTeams.map((t) => (
                      <tr key={t.team}>
                        <td>
                          <span className="team-row-label">
                            <TeamBadge team={t.team} size="sm" />
                            <span>{t.team}</span>
                          </span>
                        </td>
                        <td>{t.matches}</td>
                        <td className="text-orange"><strong>{t.avgFirstInnings.toFixed(1)}</strong></td>
                        <td>{t.avgDeathRuns.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Venues Section */}
        {showVenues && (
          <section className="analytics-section-block" aria-labelledby="venues-heading">
            <div className="analytics-sec-head">
              <div>
                <h2 id="venues-heading">Venue scoring profiles</h2>
                <p className="text-muted-dark">{filteredVenues.length} grounds shown</p>
              </div>
              <div className="light-toggle" role="group" aria-label="Venue view mode">
                <button
                  type="button"
                  className={venueView === "chart" ? "is-active" : ""}
                  onClick={() => setVenueView("chart")}
                >
                  Chart
                </button>
                <button
                  type="button"
                  className={venueView === "table" ? "is-active" : ""}
                  onClick={() => setVenueView("table")}
                >
                  Table
                </button>
              </div>
            </div>

            {venueView === "chart" ? (
              <div className="light-bar-list tabular-nums">
                {filteredVenues.map((v) => (
                  <div
                    key={v.venue}
                    className="light-bar-row-wide"
                    title={`${v.matches} matches · Highest ${v.highScore}`}
                  >
                    <span>{formatShortVenue(v.venue)}</span>
                    <div className="light-track">
                      <div
                        className="light-fill"
                        style={{
                          width: `${(v.avgFirstInnings / maxVenueAvg) * 100}%`,
                          backgroundColor: v.avgFirstInnings >= 188 ? "#FF6500" : "#525252",
                        }}
                      />
                    </div>
                    <strong>{v.avgFirstInnings.toFixed(1)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="light-table-scroll">
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>
                        <button type="button" onClick={() => toggleSort(venueSort, "venue", setVenueSort)}>
                          Venue <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button type="button" onClick={() => toggleSort(venueSort, "matches", setVenueSort)}>
                          Matches <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button
                          type="button"
                          onClick={() => toggleSort(venueSort, "avgFirstInnings", setVenueSort)}
                        >
                          Avg Total <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                      <th>
                        <button
                          type="button"
                          onClick={() => toggleSort(venueSort, "highScore", setVenueSort)}
                        >
                          Highest <ArrowUpDown size={12} aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {filteredVenues.map((v) => (
                      <tr key={v.venue}>
                        <td>{v.venue}</td>
                        <td>{v.matches}</td>
                        <td className="text-orange"><strong>{v.avgFirstInnings.toFixed(1)}</strong></td>
                        <td>{v.highScore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Batters Section */}
        {showBatters && (
          <section className="analytics-section-block" aria-labelledby="batters-heading">
            <div className="analytics-sec-head">
              <div>
                <h2 id="batters-heading">Featured batter strike-rate leaders</h2>
                <p className="text-muted-dark">
                  Verified 8-player subset from the 2023–2025 archive. Full 358-batter lookup is
                  available in the Predictor.
                </p>
              </div>
              <span className="text-muted-dark tabular-nums">{filteredPlayers.length} shown</span>
            </div>

            <div className="light-table-scroll">
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>
                      <button type="button" onClick={() => toggleSort(playerSort, "player", setPlayerSort)}>
                        Player <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>Cricsheet ID</th>
                    <th>
                      <button type="button" onClick={() => toggleSort(playerSort, "innings", setPlayerSort)}>
                        Innings <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort(playerSort, "avgStrikeRate", setPlayerSort)}
                      >
                        Strike Rate <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>Boundary Rate</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {filteredPlayers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="empty-table-light">
                        <span>No featured batter matched &ldquo;{playerQuery}&rdquo;.</span>
                        <button
                          type="button"
                          className="btn-reset-light"
                          onClick={() => setPlayerQuery("")}
                        >
                          Clear search
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredPlayers.map((p) => (
                      <tr key={p.player}>
                        <td><strong>{p.player}</strong></td>
                        <td className="text-muted-dark">{p.canonicalId}</td>
                        <td>{p.innings}</td>
                        <td className="text-orange"><strong>{p.avgStrikeRate.toFixed(1)}</strong></td>
                        <td>{p.boundaryRate}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
