import { getTeamIdentity } from "../data/teams";

interface TeamBadgeProps {
  team: string;
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
}

export function TeamBadge({ team, size = "md", onDark = false }: TeamBadgeProps) {
  const id = getTeamIdentity(team);
  return (
    <span
      className={`cf-team-badge cf-team-badge-${size} ${onDark ? "is-on-dark" : ""}`}
      style={{
        backgroundColor: id.color,
        color: id.abbr === "CSK" ? "#111111" : "#FFFFFF",
      }}
      title={id.name}
      aria-hidden="true"
    >
      {id.abbr}
    </span>
  );
}
