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
    color: "#EAB308",
    softBg: "rgba(234, 179, 8, 0.14)",
  },
  "Delhi Capitals": {
    name: "Delhi Capitals",
    abbr: "DC",
    color: "#2563EB",
    softBg: "rgba(37, 99, 235, 0.14)",
  },
  "Gujarat Titans": {
    name: "Gujarat Titans",
    abbr: "GT",
    color: "#1E3A5F",
    softBg: "rgba(30, 58, 95, 0.14)",
  },
  "Kolkata Knight Riders": {
    name: "Kolkata Knight Riders",
    abbr: "KKR",
    color: "#5B21B6",
    softBg: "rgba(91, 33, 182, 0.14)",
  },
  "Lucknow Super Giants": {
    name: "Lucknow Super Giants",
    abbr: "LSG",
    color: "#0284C7",
    softBg: "rgba(2, 132, 199, 0.14)",
  },
  "Mumbai Indians": {
    name: "Mumbai Indians",
    abbr: "MI",
    color: "#004BA0",
    softBg: "rgba(0, 75, 160, 0.14)",
  },
  "Punjab Kings": {
    name: "Punjab Kings",
    abbr: "PBKS",
    color: "#DC2626",
    softBg: "rgba(220, 38, 38, 0.14)",
  },
  "Rajasthan Royals": {
    name: "Rajasthan Royals",
    abbr: "RR",
    color: "#DB2777",
    softBg: "rgba(219, 39, 119, 0.14)",
  },
  "Royal Challengers Bengaluru": {
    name: "Royal Challengers Bengaluru",
    abbr: "RCB",
    color: "#B91C1C",
    softBg: "rgba(185, 28, 28, 0.14)",
  },
  "Sunrisers Hyderabad": {
    name: "Sunrisers Hyderabad",
    abbr: "SRH",
    color: "#FF6500",
    softBg: "rgba(255, 101, 0, 0.14)",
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
