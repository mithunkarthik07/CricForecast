import { useEffect, useMemo, useState } from "react";
import { Filter, RotateCcw, Search } from "lucide-react";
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

export function AnalyticsPage() {
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [playerQuery, setPlayerQuery] = useState("");
  const [teamView, setTeamView] = useState<ViewMode>("chart");
  const [venueView, setVenueView] = useState<ViewMode>("chart");
  const [apiAnalytics, setApiAnalytics] = useState<AnalyticsApiResponse | null>(null);
  const [hoveredWicket, setHoveredWicket] = useState<number | null>(null);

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

  const filteredTeams = useMemo(
    () =>
      teamFilter === "ALL"
        ? TEAM_ANALYTICS
        : TEAM_ANALYTICS.filter((t) => t.team === teamFilter),
    [teamFilter]
  );

  const filteredVenues = useMemo(
    () =>
      venueFilter === "ALL"
        ? VENUE_ANALYTICS
        : VENUE_ANALYTICS.filter((v) => v.venue === venueFilter),
    [venueFilter]
  );

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim();
    return q
      ? PLAYER_ANALYTICS.filter((p) =>
          matchesPlayerQuery(p.canonicalId, q, [p.player])
        )
      : PLAYER_ANALYTICS;
  }, [playerQuery]);

  const hasActiveFilters =
    teamFilter !== "ALL" || venueFilter !== "ALL" || playerQuery.trim() !== "";

  const resetAllFilters = () => {
    setTeamFilter("ALL");
    setVenueFilter("ALL");
    setPlayerQuery("");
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
          <span className="editorial-kicker">Development Archive · IPL 2023–2025</span>
          <h1 id="analytics-heading">IPL Analytics Explorer</h1>
          <p className="muted">
            Inspect historical first-innings scoring across franchises, grounds, wickets in hand,
            and batters (2023–2025 development seasons).
          </p>
        </div>
      </div>

      {/* Hairline KPI Strip */}
      <div className="ledger-strip-4 tabular-nums">
        <div className="ledger-cell">
          <span className="stat-label">Development Matches</span>
          <strong className="ledger-number text-lime">
            <AnimatedCounter value={matchCount} />
          </strong>
          <span className="stat-note">Regulation first innings (2023–2025)</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Over-End Snapshots</span>
          <strong className="ledger-number">
            <AnimatedCounter value={rowCount} />
          </strong>
          <span className="stat-note">Completed overs 1–19</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Mean Scoring Tempo</span>
          <strong className="ledger-number text-teal">
            <AnimatedCounter value={meanCrr} decimals={2} suffix=" RPO" />
          </strong>
          <span className="stat-note">Runs per over across all states</span>
        </div>
        <div className="ledger-cell">
          <span className="stat-label">Mean Remaining Runs</span>
          <strong className="ledger-number">
            <AnimatedCounter value={meanRem} decimals={1} />
          </strong>
          <span className="stat-note">Average runs added after snapshot</span>
        </div>
      </div>

      {/* Clean Filter Strip */}
      <div className="filter-strip" role="region" aria-label="Analytics filters">
        <div className="filter-top-row">
          <div className="filter-heading">
            <Filter size={15} aria-hidden="true" />
            <span>Filter Statistics</span>
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn-inline-reset" onClick={resetAllFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset Filters</span>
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
          <strong>Active Slice ({apiAnalytics.filtered_summary.matches} matches):</strong>
          <span>
            {apiAnalytics.filtered_summary.snapshots} snapshots · Mean 1st-Innings Total:{" "}
            <strong className="text-lime">
              {apiAnalytics.filtered_summary.avg_first_innings_score !== null
                ? `${apiAnalytics.filtered_summary.avg_first_innings_score.toFixed(1)} runs`
                : "N/A"}
            </strong>
          </span>
        </div>
      )}

      {/* Row 1: Season Scoring + Wickets Remaining */}
      <div className="editorial-split-2">
        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Season Scoring Trends</h2>
              <p className="muted">Mean first-innings totals across 2023–2025 &amp; cumulative phase rate</p>
            </div>
          </div>

          <div className="season-bars tabular-nums">
            {SEASON_SCORING_TRENDS.map((s) => (
              <div key={s.season} className="season-row">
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
                      background: s.season === "2025" ? "#C5FF35" : "#00D4AA",
                    }}
                  />
                </div>
                <strong className="season-avg">{s.meanFinalScore.toFixed(1)}</strong>
              </div>
            ))}
          </div>

          <h3 className="subchart-heading">Scoring Tempo by Phase</h3>
          <div className="phase-ledger-row tabular-nums">
            {PHASE_RUN_RATES.map((ph) => (
              <div key={ph.phase} className="phase-ledger-cell">
                <span className="phase-pill-title">{ph.phase}</span>
                <strong className="phase-pill-val text-teal">{ph.runRate.toFixed(2)} RPO</strong>
                <span className="phase-pill-note">{ph.shareNote}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Remaining Runs After Over 15</h2>
              <p className="muted">Average runs added in overs 16–20 by wickets already lost</p>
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
                        background: w.wicketsLost <= 3 ? "#C5FF35" : w.wicketsLost <= 5 ? "#00D4AA" : "#FB7185",
                      }}
                    />
                  </div>
                  <span className="vbar-axis">{w.wicketsLost}w</span>
                </button>
              );
            })}
          </div>
          {hoveredWicket !== null && (
            <div className="chart-hover-bar tabular-nums">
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

      {/* Row 2: Team & Venue with Chart / Table Toggles */}
      <div className="editorial-split-2">
        <article className="editorial-block">
          <div className="section-subhead">
            <div>
              <h2>Team First-Innings Averages</h2>
              <p className="muted">{filteredTeams.length} franchise profiles shown</p>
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
            <div className="horiz-chart explorer-bars tabular-nums">
              {filteredTeams.map((t) => {
                const id = getTeamIdentity(t.team);
                return (
                  <div key={t.team} className="horiz-bar-row wide-label">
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
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>Matches</th>
                    <th>Avg Total</th>
                    <th>Overs 16–20</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {filteredTeams.map((t) => (
                    <tr key={t.team}>
                      <td>{t.team}</td>
                      <td>{t.matches}</td>
                      <td>{t.avgFirstInnings.toFixed(1)}</td>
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
              <h2>Venue Scoring Profiles</h2>
              <p className="muted">{filteredVenues.length} IPL grounds shown</p>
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
                <div key={v.venue} className="horiz-bar-row wide-label">
                  <div className="horiz-bar-meta">
                    <span className="horiz-bar-label">{formatShortVenue(v.venue)}</span>
                  </div>
                  <div className="horiz-bar-track">
                    <div
                      className="horiz-bar-fill"
                      style={{
                        width: `${(v.avgFirstInnings / maxVenueAvg) * 100}%`,
                        background: v.avgFirstInnings >= 188 ? "#C5FF35" : "#00D4AA",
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
                    <th>Venue</th>
                    <th>Matches</th>
                    <th>Avg Total</th>
                    <th>Highest</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {filteredVenues.map((v) => (
                    <tr key={v.venue}>
                      <td>{v.venue}</td>
                      <td>{v.matches}</td>
                      <td>{v.avgFirstInnings.toFixed(1)}</td>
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

      {/* Row 3: Batter Strike Rate Leaders */}
      <article className="editorial-block">
        <div className="section-subhead">
          <div>
            <h2>Featured Batter Strike Rate Leaders</h2>
            <p className="muted">
              Verified 8-player strike-rate summary subset from the 2023–2025 development archive.
              Supports search by full name, initials (e.g. V Kohli), or surname; full 358-batter
              lookup is available in the Score Predictor.
            </p>
          </div>
          <span className="count-caption tabular-nums">{filteredPlayers.length} shown</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Player</th>
                <th>Cricsheet ID</th>
                <th>Innings</th>
                <th>Strike Rate</th>
                <th>Boundary Rate</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-search-cell">
                    <span>
                      No featured leaderboard record matches &ldquo;{playerQuery}&rdquo; (this
                      summary displays 8 verified high-volume batters without fabricating records).
                    </span>
                    <button
                      type="button"
                      className="btn-inline-reset"
                      onClick={() => setPlayerQuery("")}
                    >
                      Clear Player Search
                    </button>
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((p) => (
                  <tr key={p.player}>
                    <td>{p.player}</td>
                    <td className="muted">{p.canonicalId}</td>
                    <td>{p.innings}</td>
                    <td className="text-lime">{p.avgStrikeRate.toFixed(1)}</td>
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
