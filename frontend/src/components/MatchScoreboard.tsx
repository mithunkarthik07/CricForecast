import { MapPin } from "lucide-react";
import { formatShortVenue, getTeamIdentity } from "../data/teams";
import { PredictionRequest } from "../types";

interface MatchScoreboardProps {
  form: PredictionRequest;
}

export function MatchScoreboard({ form }: MatchScoreboardProps) {
  const bat = getTeamIdentity(form.batting_team);
  const bowl = getTeamIdentity(form.bowling_team);
  const overs = Math.max(1, Math.min(19, Number(form.overs_completed) || 1));
  const score = Math.max(0, Number(form.current_score) || 0);
  const wickets = Math.max(0, Math.min(9, Number(form.wickets_lost) || 0));
  const crr = score / overs;
  const ballsLeft = Math.max(0, (20 - overs) * 6);
  const wicketsInHand = Math.max(0, 10 - wickets);
  const baseUrl = import.meta.env.BASE_URL || "/";

  return (
    <div className="scoreboard-banner" role="region" aria-label="Match scoreboard summary">
      <div
        className="scoreboard-stadium-layer"
        aria-hidden="true"
        style={{ backgroundImage: `url(${baseUrl}images/stadium-hero.webp)` }}
      />
      <div className="scoreboard-overlay" aria-hidden="true" />

      <div className="scoreboard-content">
        <div className="scoreboard-top-strip">
          <span className="manual-match-tag">Manual Match</span>
          <span className="scoreboard-venue">
            <MapPin size={13} aria-hidden="true" />
            <span>{formatShortVenue(form.venue)}</span>
          </span>
        </div>

        <div className="scoreboard-main-row">
          <div className="scoreboard-teams">
            <div className="team-lockup">
              <span
                className="team-badge"
                style={{
                  borderColor: bat.color,
                  backgroundColor: bat.softBg,
                  color: bat.color,
                }}
              >
                {bat.abbr}
              </span>
              <div>
                <span className="team-role">Batting</span>
                <strong className="team-name">{bat.name}</strong>
              </div>
            </div>

            <span className="versus-sep" aria-hidden="true">
              vs
            </span>

            <div className="team-lockup">
              <span
                className="team-badge"
                style={{
                  borderColor: bowl.color,
                  backgroundColor: bowl.softBg,
                  color: bowl.color,
                }}
              >
                {bowl.abbr}
              </span>
              <div>
                <span className="team-role">Bowling</span>
                <strong className="team-name">{bowl.name}</strong>
              </div>
            </div>
          </div>

          <div className="scoreboard-metrics tabular-nums">
            <div className="sb-score-block">
              <span className="sb-score-big">
                {score}/{wickets}
              </span>
              <span className="sb-overs-sub">({overs}.0 / 20 ov)</span>
            </div>

            <div className="sb-stat-strip">
              <div className="sb-stat-cell">
                <span className="sb-stat-label">CRR</span>
                <strong>{crr.toFixed(2)}</strong>
              </div>
              <div className="sb-stat-cell">
                <span className="sb-stat-label">Balls Left</span>
                <strong>{ballsLeft}</strong>
              </div>
              <div className="sb-stat-cell">
                <span className="sb-stat-label">Wkts Left</span>
                <strong>{wicketsInHand}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
