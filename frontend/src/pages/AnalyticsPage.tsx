import { useEffect, useMemo, useState } from "react";
import { Filter, Search } from "lucide-react";
import { AnalyticsApiResponse, fetchAnalytics } from "../api/client";
import { AnimatedCounter } from "../components/AnimatedCounter";
import {
  HELD_OUT_2026_RESULTS,
  PHASE_RUN_RATES,
  PLAYER_ANALYTICS,
  SEASON_SCORING_TRENDS,
  TEAM_ANALYTICS,
  VENUE_ANALYTICS,
  WICKET_REMAINING_OVER15,
} from "../data/mockData";
import { formatShortVenue, getTeamIdentity } from "../data/teams";

export function AnalyticsPage() {
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [playerQuery, setPlayerQuery] = useState("");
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
    const q = playerQuery.trim().toLowerCase();
    return q
      ? PLAYER_ANALYTICS.filter((p) => p.player.toLowerCase().includes(q))
      : PLAYER_ANALYTICS;
  }, [playerQuery]);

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
          <span className="eyebrow">Development Dataset · 2023–2025</span>
          <h1 id="analytics-heading">IPL Analytics Explorer</h1>
          <p className="muted">
            Explore historical first-innings scoring trends across teams, venues, wickets in hand,
            and active batters (strictly 2023–2025 development data; 2026 remains sealed).
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="stats-grid-4 tabular-nums">
        <div className="stat-tile">
          <span className="stat-label">Development Matches</span>
          <strong className="stat-number text-lime">
            <AnimatedCounter value={matchCount} />
          </strong>
          <span className="stat-note">Regulation first innings (2023–2025)</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Over-End Snapshots</span>
          <strong className="stat-number">
            <AnimatedCounter value={rowCount} />
          </strong>
          <span className="stat-note">Completed overs 1–19</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Mean Scoring Tempo</span>
          <strong className="stat-number text-teal">
            <AnimatedCounter value={meanCrr} decimals={2} suffix=" RPO" />
          </strong>
          <span className="stat-note">Across all eligible snapshots</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Mean Remaining Runs</span>
          <strong className="stat-number">
            <AnimatedCounter value={meanRem} decimals={1} />
          </strong>
          <span className="stat-note">Average runs added after snapshot</span>
        </div>
      </div>

      {/* Filters */}
      <div className="panel-surface filter-bar" role="region" aria-label="Analytics filters">
        <div className="filter-heading">
          <Filter size={15} aria-hidden="true" />
          <span>Slice Explorer</span>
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
                placeholder="e.g. Kohli, Suryakumar"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {apiAnalytics?.filtered_summary && (teamFilter !== "ALL" || venueFilter !== "ALL") && (
        <div className="panel-surface filtered-callout tabular-nums" role="status">
          <strong>Live Filtered Slice ({apiAnalytics.filtered_summary.matches} matches):</strong>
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

      {/* Bento Dashboard Grid */}
      <div className="analytics-bento">
        {/* Season Trends + Phase Tempo */}
        <article className="panel-surface bento-card">
          <div className="card-head">
            <h2>Season Scoring Trends (2023–2025)</h2>
            <span className="badge-soft">Mean &amp; Peak</span>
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

          <h3 className="subchart-heading">Cumulative Tempo by Phase</h3>
          <div className="phase-pills-row tabular-nums">
            {PHASE_RUN_RATES.map((ph) => (
              <div key={ph.phase} className="phase-pill-card">
                <span className="phase-pill-title">{ph.phase}</span>
                <strong className="phase-pill-val text-teal">{ph.runRate.toFixed(2)} RPO</strong>
                <span className="phase-pill-note">{ph.shareNote}</span>
              </div>
            ))}
          </div>
        </article>

        {/* Wicket-Dependent Scoring at Over 15 */}
        <article className="panel-surface bento-card">
          <div className="card-head">
            <h2>Remaining Runs After Over 15 by Wickets Lost</h2>
            <span className="badge-soft">Overs 16–20</span>
          </div>
          <p className="muted chart-subcopy">
            Mean runs added in the last 5 overs declines sharply once five or more wickets have fallen.
          </p>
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

        {/* Team Scoring */}
        <article className="panel-surface bento-card">
          <div className="card-head">
            <h2>Team First-Innings Averages</h2>
            <span className="badge-soft">{filteredTeams.length} teams</span>
          </div>
          <div className="horiz-chart compact-bars tabular-nums">
            {filteredTeams.map((t) => {
              const id = getTeamIdentity(t.team);
              return (
                <div key={t.team} className="horiz-bar-row">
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
        </article>

        {/* Venue Scoring Profiles */}
        <article className="panel-surface bento-card">
          <div className="card-head">
            <h2>Venue Scoring Profiles</h2>
            <span className="badge-soft">{filteredVenues.length} grounds</span>
          </div>
          <div className="horiz-chart compact-bars tabular-nums">
            {filteredVenues.map((v) => (
              <div key={v.venue} className="horiz-bar-row">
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
        </article>

        {/* Batter Leaders Full Width */}
        <article className="panel-surface bento-card full-span">
          <div className="card-head">
            <h2>Batter Strike Rate Leaders</h2>
            <span className="badge-soft">{filteredPlayers.length} batters shown</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Innings</th>
                  <th>Strike Rate</th>
                  <th>Boundary Rate</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {filteredPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      No players matched &ldquo;{playerQuery}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredPlayers.map((p) => (
                    <tr key={p.player}>
                      <td>{p.player}</td>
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
      </div>
    </section>
  );
}
