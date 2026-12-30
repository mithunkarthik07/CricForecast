export interface TeamIdentity {
  name: string;
  abbr: string;
  color: string;
  softBg: string;
}

export const TEAM_IDENTITIES: Record<string, TeamIdentity> = {
  "Chennai Super Kings": {
    name: "Chennai Super Kings",
    abbr: "CSK",
    color: "#FACC15",
    softBg: "rgba(250, 204, 21, 0.14)",
  },
  "Delhi Capitals": {
    name: "Delhi Capitals",
    abbr: "DC",
    color: "#60A5FA",
    softBg: "rgba(96, 165, 250, 0.14)",
  },
  "Gujarat Titans": {
    name: "Gujarat Titans",
    abbr: "GT",
    color: "#38BDF8",
    softBg: "rgba(56, 189, 248, 0.14)",
  },
  "Kolkata Knight Riders": {
    name: "Kolkata Knight Riders",
    abbr: "KKR",
    color: "#A78BFA",
    softBg: "rgba(167, 139, 250, 0.14)",
  },
  "Lucknow Super Giants": {
    name: "Lucknow Super Giants",
    abbr: "LSG",
    color: "#2DD4BF",
    softBg: "rgba(45, 212, 191, 0.14)",
  },
  "Mumbai Indians": {
    name: "Mumbai Indians",
    abbr: "MI",
    color: "#3B82F6",
    softBg: "rgba(59, 130, 246, 0.14)",
  },
  "Punjab Kings": {
    name: "Punjab Kings",
    abbr: "PBKS",
    color: "#FB7185",
    softBg: "rgba(251, 113, 133, 0.14)",
  },
  "Rajasthan Royals": {
    name: "Rajasthan Royals",
    abbr: "RR",
    color: "#F472B6",
    softBg: "rgba(244, 114, 182, 0.14)",
  },
  "Royal Challengers Bengaluru": {
    name: "Royal Challengers Bengaluru",
    abbr: "RCB",
    color: "#EF4444",
    softBg: "rgba(239, 68, 68, 0.15)",
  },
  "Sunrisers Hyderabad": {
    name: "Sunrisers Hyderabad",
    abbr: "SRH",
    color: "#FB923C",
    softBg: "rgba(251, 146, 60, 0.15)",
  },
};

export function getTeamIdentity(teamName: string): TeamIdentity {
  if (TEAM_IDENTITIES[teamName]) {
    return TEAM_IDENTITIES[teamName];
  }
  const words = teamName.trim().split(/\s+/).filter(Boolean);
  const abbr =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("")
      : teamName.slice(0, 3).toUpperCase() || "IPL";
  return {
    name: teamName,
    abbr,
    color: "#00D4AA",
    softBg: "rgba(0, 212, 170, 0.14)",
  };
}

export function formatShortVenue(venue: string): string {
  const short = venue.split(",")[0]?.trim() || venue;
  return short
    .replace("Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium", "Ekana Cricket Stadium")
    .replace("Maharaja Yadavindra Singh International Cricket Stadium", "New Chandigarh Stadium")
    .replace("Himachal Pradesh Cricket Association Stadium", "HPCA Stadium")
    .replace("Rajiv Gandhi International Stadium", "Uppal Stadium");
}
