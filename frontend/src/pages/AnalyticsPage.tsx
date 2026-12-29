import { useMemo, useState } from "react";
import { PLAYER_ANALYTICS, TEAM_ANALYTICS, VENUE_ANALYTICS } from "../data/mockData";

export function AnalyticsPage() {
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [playerQuery, setPlayerQuery] = useState("");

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

  return (
    <section className="page-section" aria-labelledby="analytics-heading">
      <h1 id="analytics-heading">IPL Analytics Explorer</h1>
      <p className="muted">
        Explore historical first-innings scoring patterns across teams, venues, and batters.
      </p>

      <div className="card filter-bar">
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
          <input
            id="filter-player"
            type="search"
            placeholder="e.g. Kohli, Suryakumar"
            value={playerQuery}
            onChange={(e) => setPlayerQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="analytics-grid">
        <article className="card">
          <h2>Team First-Innings Averages</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Matches</th>
                  <th>Avg Total</th>
                  <th>Avg Overs 16–20</th>
                </tr>
              </thead>
              <tbody>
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

        <article className="card">
          <h2>Venue Scoring Profiles</h2>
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
              <tbody>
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

        <article className="card full-span">
          <h2>Batter Strike Rate Leaders</h2>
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
              <tbody>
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
                      <td>{p.avgStrikeRate.toFixed(1)}</td>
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
