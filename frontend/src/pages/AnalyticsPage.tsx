import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Filter, RotateCcw, Search } from "lucide-react";
import { AnalyticsApiResponse, fetchAnalytics } from "../api/client";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { SeamDivider } from "../components/CricketMotifs";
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

type ViewMode = "chart" | "table";
type SortDir = "asc" | "desc";

export function AnalyticsPage() {
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [playerQuery, setPlayerQuery] = useState("");
  const [teamView, setTeamView] = useState<ViewMode>("chart");
  const [venueView, setVenueView] = useState<ViewMode>("chart");
  const [teamSort, setTeamSort] = useState<{ key: "team" | "matches" | "avgFirstInnings" | "avgDeathRuns"; dir: SortDir }>({
    key: "avgFirstInnings",
    dir: "desc",
  });
  const [venueSort, setVenueSort] = useState<{ key: "venue" | "matches" | "avgFirstInnings" | "highScore"; dir: SortDir }>({
    key: "avgFirstInnings",
    dir: "desc",
  });
  const [playerSort, setPlayerSort] = useState<{ key: "player" | "innings" | "avgStrikeRate"; dir: SortDir }>({
    key: "avgStrikeRate",
    dir: "desc",
  });
  const [apiAnalytics, setApiAnalytics] = useState<AnalyticsApiResponse | null>(null);
  const [hoveredWicket, setHoveredWicket] = useState<number | null>(null);
  const [hoveredTeam, setHoveredTeam] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAnalytics(teamFilter, venueFilter).then((data) => {
      if (active && data) {
        setApiAnalytics(data);
      }
    });
    return () => {
      active = false;
    };
  }, [teamFilter, venueFilter]);

  const filteredTeams = useMemo(() => {
    const base =
      teamFilter === "ALL"
        ? TEAM_ANALYTICS
        : TEAM_ANALYTICS.filter((t) => t.team === teamFilter);
    return [...base].sort((a, b) => {
      const mul = teamSort.dir === "asc" ? 1 : -1;
      if (teamSort.key === "team") return a.team.localeCompare(b.team) * mul;
      return (a[teamSort.key] - b[teamSort.key]) * mul;
    });
  }, [teamFilter, teamSort]);

  const filteredVenues = useMemo(() => {
    const base =
      venueFilter === "ALL"
        ? VENUE_ANALYTICS
        : VENUE_ANALYTICS.filter((v) => v.venue === venueFilter);
    return [...base].sort((a, b) => {
      const mul = venueSort.dir === "asc" ? 1 : -1;
      if (venueSort.key === "venue") return a.venue.localeCompare(b.venue) * mul;
      return (a[venueSort.key] - b[venueSort.key]) * mul;
    });
  }, [venueFilter, venueSort]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim();
    const base = q
      ? PLAYER_ANALYTICS.filter((p) => matchesPlayerQuery(p.canonicalId, q, [p.player]))
      : PLAYER_ANALYTICS;
    return [...base].sort((a, b) => {
      const mul = playerSort.dir === "asc" ? 1 : -1;
      if (playerSort.key === "player") return a.player.localeCompare(b.player) * mul;
      return (a[playerSort.key] - b[playerSort.key]) * mul;
    });
  }, [playerQuery, playerSort]);

  const hasActiveFilters =
    teamFilter !== "ALL" || venueFilter !== "ALL" || playerQuery.trim() !== "";

  const resetAllFilters = () => {
    setTeamFilter("ALL");
    setVenueFilter("ALL");
    setPlayerQuery("");
  };

  const toggleSort = <T extends string>(
    current: { key: T; dir: SortDir },
    key: T,
    setter: (next: { key: T; dir: SortDir }) => void
  ) => {
    if (current.key === key) {
      setter({ key, dir: current.dir === "desc" ? "asc" : "desc" });
    } else {
      setter({ key, dir: "desc" });
    }
  };

  const matchCount = apiAnalytics?.match_count || HELD_OUT_2026_RESULTS.devMatches;
  const rowCount = apiAnalytics?.row_count || HELD_OUT_2026_RESULTS.devRows;
  const meanCrr = apiAnalytics?.distributions?.current_run_rate?.mean ?? 8.78;
  const meanRem = apiAnalytics?.distributions?.remaining_runs?.mean ?? 99.2;

  const maxTeamAvg = Math.max(...TEAM_ANALYTICS.map((t) => t.avgFirstInnings));
  const maxVenueAvg = Math.max(...VENUE_ANALYTICS.map((v) => v.avgFirstInnings));
  const maxWicketRem = Math.max(...WICKET_REMAINING_OVER15.map((w) => w.meanRemainingRunsAfter15));

  return (
    <section className="page-section" aria-labelledby="analytics-heading">
      <div className="section-header">
        <div>
          <span className="editorial-kicker">Development archive · IPL 2023–2025</span>
          <h1 id="analytics-heading">IPL Analytics Explorer</h1>
          <p className="muted">
            Inspect historical first-innings scoring across teams, venues, wickets lost, and batters
            from the 2023–2025 development dataset.
          </p>
        </div>
      </div>

      {/* Single Statistics Strip */}
      <div className="ledger-strip-4 tabular-nums">
        <div className="ledger-cell">
          <span className="stat-label">Development matches</span>
          <strong className="ledger-number text-orange">
            <AnimatedCounter value={matchCount} />
          </strong>
          <span className="stat-note">Regulation first innings (2023–2025)</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Over-end snapshots</span>
          <strong className="ledger-number">
            <AnimatedCounter value={rowCount} />
          </strong>
          <span className="stat-note">Completed overs 1–19</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Mean scoring rate</span>
          <strong className="ledger-number">
            <AnimatedCounter value={meanCrr} decimals={2} suffix=" RPO" />
          </strong>
          <span className="stat-note">Across all over snapshots</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Mean remaining runs</span>
          <strong className="ledger-number">
            <AnimatedCounter value={meanRem} decimals={1} />
          </strong>
          <span className="stat-note">Average runs added after snapshot</span>
        </div>
      </div>

      {/* Compact Horizontal Filter Bar */}
      <div className="filter-strip" role="region" aria-label="Analytics filters">
        <div className="filter-top-row">
          <div className="filter-heading">
            <Filter size={15} aria-hidden="true" />
            <span>Filter statistics</span>
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn-inline-reset" onClick={resetAllFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        <div className="filter-controls">
          <div className="field">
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

          <div className="field">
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

          <div className="field">
            <label htmlFor="filter-player">Search Player</label>
            <div className="input-with-icon">
              <Search size={14} aria-hidden="true" />
              <input
                id="filter-player"
                type="search"
                placeholder="e.g. Virat Kohli, V Kohli, Kohli"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {apiAnalytics?.filtered_summary && (teamFilter !== "ALL" || venueFilter !== "ALL") && (
        <div className="filtered-callout-line tabular-nums" role="status">
          <strong>Active slice ({apiAnalytics.filtered_summary.matches} matches):</strong>
          <span>
            {apiAnalytics.filtered_summary.snapshots} snapshots · Mean 1st-innings total:{" "}
            <strong className="text-orange">
              {apiAnalytics.filtered_summary.avg_first_innings_score !== null
                ? `${apiAnalytics.filtered_summary.avg_first_innings_score.toFixed(1)} runs`
                : "N/A"}
            </strong>
          </span>
        </div>
      )}

      {/* Row 1: Season Trends + Wicket-Dependent Scoring */}
      <div className="editorial-split-2">
        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Season scoring trends</h2>
              <p className="muted">Average first-innings scores (2023–2025) &amp; phase scoring rates</p>
            </div>
          </div>

          <div className="season-bars tabular-nums">
            {SEASON_SCORING_TRENDS.map((s) => (
              <div
                key={s.season}
                className="season-row"
                title={`IPL ${s.season}: Mean ${s.meanFinalScore.toFixed(1)}, High ${s.maxFinalScore} (${s.matches} matches)`}
              >
                <div className="season-meta">
                  <strong>IPL {s.season}</strong>
                  <span className="muted">
                    {s.matches} matches · High {s.maxFinalScore}
                  </span>
                </div>
                <div className="horiz-bar-track">
                  <div
                    className="horiz-bar-fill"
                    style={{
                      width: `${(s.meanFinalScore / 210) * 100}%`,
                      background: s.season === "2025" ? "#FF6500" : "#525252",
                    }}
                  />
                </div>
                <strong className="season-avg">{s.meanFinalScore.toFixed(1)}</strong>
              </div>
            ))}
          </div>

          <h3 className="subchart-heading">Scoring rate by innings phase</h3>
          <div className="phase-ledger-row tabular-nums">
            {PHASE_RUN_RATES.map((ph) => (
              <div key={ph.phase} className="phase-ledger-cell">
                <span className="phase-pill-title">{ph.phase}</span>
                <strong className="phase-pill-val text-orange">{ph.runRate.toFixed(2)} RPO</strong>
                <span className="phase-pill-note">{ph.shareNote}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Remaining runs after Over 15</h2>
              <p className="muted">Average runs added in overs 16–20 grouped by wickets lost</p>
            </div>
          </div>

          <div className="vertical-bars-chart tabular-nums" role="region" aria-label="Remaining runs by wickets lost">
            {WICKET_REMAINING_OVER15.map((w) => {
              const pct = Math.max(8, (w.meanRemainingRunsAfter15 / maxWicketRem) * 100);
              const active = hoveredWicket === w.wicketsLost;
              return (
                <button
                  key={w.wicketsLost}
                  type="button"
                  className={`vbar-col ${active ? "is-active" : ""}`}
                  onMouseEnter={() => setHoveredWicket(w.wicketsLost)}
                  onMouseLeave={() => setHoveredWicket(null)}
                  onFocus={() => setHoveredWicket(w.wicketsLost)}
                  onBlur={() => setHoveredWicket(null)}
                >
                  <span className="vbar-top-val">{w.meanRemainingRunsAfter15.toFixed(0)}</span>
                  <div className="vbar-track">
                    <div
                      className="vbar-fill"
                      style={{
                        height: `${pct}%`,
                        background:
                          w.wicketsLost <= 3
                            ? "#FF6500"
                            : w.wicketsLost <= 5
                            ? "#A3A3A3"
                            : "#525252",
                      }}
                    />
                  </div>
                  <span className="vbar-axis">{w.wicketsLost}w</span>
                </button>
              );
            })}
          </div>
          {hoveredWicket !== null && (
            <div className="chart-hover-bar tabular-nums" role="status">
              {(() => {
                const pt = WICKET_REMAINING_OVER15.find((x) => x.wicketsLost === hoveredWicket);
                return pt ? (
                  <span>
                    <strong>{pt.wicketsLost} wickets lost at Over 15:</strong>{" "}
                    {pt.meanRemainingRunsAfter15.toFixed(1)} avg remaining runs ({pt.matches} innings)
                  </span>
                ) : null;
              })()}
            </div>
          )}
        </article>
      </div>

      <SeamDivider />

      {/* Row 2: Team & Venue Profiles with Chart / Table Switch & Sortable Tables */}
      <div className="editorial-split-2">
        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Team first-innings averages</h2>
              <p className="muted">{filteredTeams.length} franchises · hover a bar for sample counts</p>
            </div>
            <div className="segmented-toggle" role="group" aria-label="Team view mode">
              <button
                type="button"
                className={`seg-btn ${teamView === "chart" ? "is-active" : ""}`}
                onClick={() => setTeamView("chart")}
              >
                Chart
              </button>
              <button
                type="button"
                className={`seg-btn ${teamView === "table" ? "is-active" : ""}`}
                onClick={() => setTeamView("table")}
              >
                Table
              </button>
            </div>
          </div>

          {teamView === "chart" ? (
            <>
              <div className="horiz-chart explorer-bars tabular-nums">
                {filteredTeams.map((t) => {
                  const id = getTeamIdentity(t.team);
                  return (
                    <div
                      key={t.team}
                      className="horiz-bar-row wide-label"
                      onMouseEnter={() => setHoveredTeam(t.team)}
                      onMouseLeave={() => setHoveredTeam(null)}
                    >
                      <div className="horiz-bar-meta">
                        <span className="horiz-bar-label">
                          <span
                            className="mini-abbr"
                            style={{ color: id.color, borderColor: id.color }}
                          >
                            {id.abbr}
                          </span>
                          {t.team}
                        </span>
                      </div>
                      <div className="horiz-bar-track">
                        <div
                          className="horiz-bar-fill"
                          style={{
                            width: `${(t.avgFirstInnings / maxTeamAvg) * 100}%`,
                            background: id.color,
                          }}
                        />
                      </div>
                      <span className="horiz-bar-value">{t.avgFirstInnings.toFixed(1)}</span>
                    </div>
                  );
                })}
              </div>
              {hoveredTeam && (
                <div className="chart-hover-bar tabular-nums" role="status">
                  {(() => {
                    const row = filteredTeams.find((x) => x.team === hoveredTeam);
                    return row ? (
                      <span>
                        <strong>{row.team}:</strong> {row.matches} matches · Avg total{" "}
                        {row.avgFirstInnings.toFixed(1)} · Death overs avg {row.avgDeathRuns.toFixed(1)}
                      </span>
                    ) : null;
                  })()}
                </div>
              )}
            </>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(teamSort, "team", setTeamSort)}
                      >
                        Team <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(teamSort, "matches", setTeamSort)}
                      >
                        Matches <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(teamSort, "avgFirstInnings", setTeamSort)}
                      >
                        Avg Total <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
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
                      <td>{t.team}</td>
                      <td>{t.matches}</td>
                      <td className="text-orange">{t.avgFirstInnings.toFixed(1)}</td>
                      <td>{t.avgDeathRuns.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Venue scoring profiles</h2>
              <p className="muted">{filteredVenues.length} IPL grounds · highest scoring in orange</p>
            </div>
            <div className="segmented-toggle" role="group" aria-label="Venue view mode">
              <button
                type="button"
                className={`seg-btn ${venueView === "chart" ? "is-active" : ""}`}
                onClick={() => setVenueView("chart")}
              >
                Chart
              </button>
              <button
                type="button"
                className={`seg-btn ${venueView === "table" ? "is-active" : ""}`}
                onClick={() => setVenueView("table")}
              >
                Table
              </button>
            </div>
          </div>

          {venueView === "chart" ? (
            <div className="horiz-chart explorer-bars tabular-nums">
              {filteredVenues.map((v) => (
                <div
                  key={v.venue}
                  className="horiz-bar-row wide-label"
                  title={`${v.venue}: ${v.matches} matches, High ${v.highScore}`}
                >
                  <div className="horiz-bar-meta">
                    <span className="horiz-bar-label">{formatShortVenue(v.venue)}</span>
                  </div>
                  <div className="horiz-bar-track">
                    <div
                      className="horiz-bar-fill"
                      style={{
                        width: `${(v.avgFirstInnings / maxVenueAvg) * 100}%`,
                        background: v.avgFirstInnings >= 188 ? "#FF6500" : "#737373",
                      }}
                    />
                  </div>
                  <span className="horiz-bar-value">{v.avgFirstInnings.toFixed(1)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(venueSort, "venue", setVenueSort)}
                      >
                        Venue <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(venueSort, "matches", setVenueSort)}
                      >
                        Matches <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => toggleSort(venueSort, "avgFirstInnings", setVenueSort)}
                      >
                        Avg Total <ArrowUpDown size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-header-btn"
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
                      <td className="text-orange">{v.avgFirstInnings.toFixed(1)}</td>
                      <td>{v.highScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>

      <SeamDivider />

      {/* Row 3: Sortable Featured Batter Strike Rate Leaders */}
      <article className="editorial-block">
        <div className="section-subhead">
          <div>
            <h2>Featured batter strike-rate leaders</h2>
            <p className="muted">
              Verified 8-player subset from the 2023–2025 development archive. Search by full name,
              initials (V Kohli), or surname; full 358-batter lookup is available on the Predictor page.
            </p>
          </div>
          <span className="count-caption tabular-nums">{filteredPlayers.length} shown</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => toggleSort(playerSort, "player", setPlayerSort)}
                  >
                    Player <ArrowUpDown size={12} aria-hidden="true" />
                  </button>
                </th>
                <th>Cricsheet ID</th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => toggleSort(playerSort, "innings", setPlayerSort)}
                  >
                    Innings <ArrowUpDown size={12} aria-hidden="true" />
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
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
                  <td colSpan={5} className="empty-search-cell">
                    <span>
                      No featured leaderboard record matches &ldquo;{playerQuery}&rdquo; (this
                      summary shows 8 verified batters without fabricating missing records).
                    </span>
                    <button
                      type="button"
                      className="btn-inline-reset"
                      onClick={() => setPlayerQuery("")}
                    >
                      Clear player search
                    </button>
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((p) => (
                  <tr key={p.player}>
                    <td>{p.player}</td>
                    <td className="muted">{p.canonicalId}</td>
                    <td>{p.innings}</td>
                    <td className="text-orange">{p.avgStrikeRate.toFixed(1)}</td>
                    <td>{p.boundaryRate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
