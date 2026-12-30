export interface PlayerAliasEntry {
  canonicalId: string;
  fullName: string;
  aliases?: string[];
}

export const PLAYER_ALIAS_ENTRIES: PlayerAliasEntry[] = [
  { canonicalId: "V Kohli", fullName: "Virat Kohli" },
  { canonicalId: "RD Gaikwad", fullName: "Ruturaj Gaikwad" },
  { canonicalId: "RG Sharma", fullName: "Rohit Sharma" },
  { canonicalId: "SA Yadav", fullName: "Suryakumar Yadav", aliases: ["SKY"] },
  { canonicalId: "MS Dhoni", fullName: "MS Dhoni", aliases: ["Mahendra Singh Dhoni", "MSD"] },
  { canonicalId: "Shubman Gill", fullName: "Shubman Gill", aliases: ["S Gill"] },
  { canonicalId: "KL Rahul", fullName: "KL Rahul", aliases: ["Lokesh Rahul"] },
  { canonicalId: "SV Samson", fullName: "Sanju Samson" },
  { canonicalId: "RR Pant", fullName: "Rishabh Pant" },
  { canonicalId: "HH Pandya", fullName: "Hardik Pandya" },
  { canonicalId: "KH Pandya", fullName: "Krunal Pandya" },
  { canonicalId: "YBK Jaiswal", fullName: "Yashasvi Jaiswal" },
  { canonicalId: "SS Iyer", fullName: "Shreyas Iyer" },
  { canonicalId: "VR Iyer", fullName: "Venkatesh Iyer" },
  { canonicalId: "Abhishek Sharma", fullName: "Abhishek Sharma" },
  { canonicalId: "TM Head", fullName: "Travis Head" },
  { canonicalId: "TH David", fullName: "Tim David" },
  { canonicalId: "H Klaasen", fullName: "Heinrich Klaasen" },
  { canonicalId: "RK Singh", fullName: "Rinku Singh" },
  { canonicalId: "Tilak Varma", fullName: "Tilak Varma" },
  { canonicalId: "B Sai Sudharsan", fullName: "Sai Sudharsan" },
  { canonicalId: "N Pooran", fullName: "Nicholas Pooran" },
  { canonicalId: "Ishan Kishan", fullName: "Ishan Kishan" },
  { canonicalId: "S Dube", fullName: "Shivam Dube" },
  { canonicalId: "R Parag", fullName: "Riyan Parag" },
  { canonicalId: "RA Jadeja", fullName: "Ravindra Jadeja" },
  { canonicalId: "AR Patel", fullName: "Axar Patel" },
  { canonicalId: "F du Plessis", fullName: "Faf du Plessis" },
  { canonicalId: "JC Buttler", fullName: "Jos Buttler" },
  { canonicalId: "SP Narine", fullName: "Sunil Narine" },
  { canonicalId: "AD Russell", fullName: "Andre Russell" },
  { canonicalId: "Q de Kock", fullName: "Quinton de Kock" },
  { canonicalId: "GJ Maxwell", fullName: "Glenn Maxwell" },
  { canonicalId: "SO Hetmyer", fullName: "Shimron Hetmyer" },
  { canonicalId: "MR Marsh", fullName: "Mitchell Marsh" },
  { canonicalId: "DA Miller", fullName: "David Miller" },
  { canonicalId: "MP Stoinis", fullName: "Marcus Stoinis" },
  { canonicalId: "LS Livingstone", fullName: "Liam Livingstone" },
  { canonicalId: "JM Bairstow", fullName: "Jonny Bairstow" },
  { canonicalId: "P Simran Singh", fullName: "Prabhsimran Singh", aliases: ["Prabhsimran"] },
  { canonicalId: "JM Sharma", fullName: "Jitesh Sharma" },
  { canonicalId: "JJ Bumrah", fullName: "Jasprit Bumrah" },
  { canonicalId: "R Ashwin", fullName: "Ravichandran Ashwin" },
  { canonicalId: "B Kumar", fullName: "Bhuvneshwar Kumar" },
  { canonicalId: "YS Chahal", fullName: "Yuzvendra Chahal" },
  { canonicalId: "PD Salt", fullName: "Phil Salt" },
  { canonicalId: "N Wadhera", fullName: "Nehal Wadhera" },
  { canonicalId: "DP Conway", fullName: "Devon Conway" },
  { canonicalId: "AM Rahane", fullName: "Ajinkya Rahane" },
  { canonicalId: "DJ Hooda", fullName: "Deepak Hooda" },
];

const ENTRY_BY_CANONICAL = new Map<string, PlayerAliasEntry>(
  PLAYER_ALIAS_ENTRIES.map((e) => [e.canonicalId.toLowerCase(), e])
);

function normalizeSearchText(text: string): string {
  return text.toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();
}

export function getPlayerFullName(canonicalId: string): string {
  const found = ENTRY_BY_CANONICAL.get(canonicalId.trim().toLowerCase());
  return found ? found.fullName : canonicalId;
}

export function formatPlayerOptionLabel(canonicalId: string): string {
  const full = getPlayerFullName(canonicalId);
  if (full !== canonicalId) {
    return `${full} (${canonicalId})`;
  }
  return canonicalId;
}

export function matchesPlayerQuery(
  playerNameOrId: string,
  rawQuery: string,
  extraNames: string[] = []
): boolean {
  const q = normalizeSearchText(rawQuery);
  if (!q) return true;

  const terms = q
    .split(",")
    .map((t) => normalizeSearchText(t))
    .filter(Boolean);
  if (terms.length === 0) return true;

  const entry = ENTRY_BY_CANONICAL.get(playerNameOrId.trim().toLowerCase());
  const candidates = [
    playerNameOrId,
    entry?.fullName ?? "",
    ...(entry?.aliases ?? []),
    ...extraNames,
  ]
    .map(normalizeSearchText)
    .filter(Boolean);

  return terms.some((term) => candidates.some((cand) => cand.includes(term)));
}
