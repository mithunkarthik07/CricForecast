import { OptionsResponse } from "../types";

export const UNKNOWN_BATTER_LABEL = "Unknown";

export const DEFAULT_OPTIONS: OptionsResponse = {
  teams: [
    "Chennai Super Kings",
    "Delhi Capitals",
    "Gujarat Titans",
    "Kolkata Knight Riders",
    "Lucknow Super Giants",
    "Mumbai Indians",
    "Punjab Kings",
    "Rajasthan Royals",
    "Royal Challengers Bengaluru",
    "Sunrisers Hyderabad",
  ],
  venues: [
    "Arun Jaitley Stadium",
    "Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium, Lucknow",
    "Barsapara Cricket Stadium, Guwahati",
    "Eden Gardens, Kolkata",
    "Himachal Pradesh Cricket Association Stadium, Dharamsala",
    "M. Chinnaswamy Stadium",
    "MA Chidambaram Stadium",
    "Maharaja Yadavindra Singh International Cricket Stadium, New Chandigarh",
    "Narendra Modi Stadium, Ahmedabad",
    "Rajiv Gandhi International Stadium, Uppal",
    "Sawai Mansingh Stadium, Jaipur",
    "Wankhede Stadium, Mumbai",
  ],
  players: [
    "V Kohli",
    "RG Sharma",
    "MS Dhoni",
    "SA Yadav",
    "Shubman Gill",
    "KL Rahul",
    "SV Samson",
    "RR Pant",
    "HH Pandya",
    "RD Gaikwad",
    "YBK Jaiswal",
    "SS Iyer",
    "Abhishek Sharma",
    "TM Head",
    "TH David",
    "H Klaasen",
    "RK Singh",
    "Tilak Varma",
    "B Sai Sudharsan",
    "N Pooran",
  ],
};

export interface TeamStat {
  team: string;
  matches: number;
  avgFirstInnings: number;
  avgDeathRuns: number;
}

export interface VenueStat {
  venue: string;
  matches: number;
  avgFirstInnings: number;
  highScore: number;
}

export interface PlayerStat {
  player: string;
  canonicalId: string;
  innings: number;
  avgStrikeRate: number;
  boundaryRate: string;
}

export const TEAM_ANALYTICS: TeamStat[] = [
  { team: "Sunrisers Hyderabad", matches: 29, avgFirstInnings: 196.4, avgDeathRuns: 56.2 },
  { team: "Royal Challengers Bengaluru", matches: 30, avgFirstInnings: 189.8, avgDeathRuns: 53.7 },
  { team: "Kolkata Knight Riders", matches: 28, avgFirstInnings: 187.1, avgDeathRuns: 52.1 },
  { team: "Mumbai Indians", matches: 31, avgFirstInnings: 186.5, avgDeathRuns: 54.0 },
  { team: "Punjab Kings", matches: 27, avgFirstInnings: 183.9, avgDeathRuns: 50.8 },
  { team: "Chennai Super Kings", matches: 29, avgFirstInnings: 182.3, avgDeathRuns: 51.4 },
  { team: "Gujarat Titans", matches: 30, avgFirstInnings: 181.2, avgDeathRuns: 49.5 },
  { team: "Rajasthan Royals", matches: 28, avgFirstInnings: 180.6, avgDeathRuns: 48.9 },
  { team: "Lucknow Super Giants", matches: 27, avgFirstInnings: 178.4, avgDeathRuns: 47.6 },
  { team: "Delhi Capitals", matches: 27, avgFirstInnings: 176.9, avgDeathRuns: 47.2 },
];

export const VENUE_ANALYTICS: VenueStat[] = [
  { venue: "M. Chinnaswamy Stadium", matches: 24, avgFirstInnings: 195.2, highScore: 287 },
  { venue: "Eden Gardens, Kolkata", matches: 26, avgFirstInnings: 191.5, highScore: 261 },
  { venue: "Wankhede Stadium, Mumbai", matches: 27, avgFirstInnings: 189.0, highScore: 235 },
  { venue: "Rajiv Gandhi International Stadium, Uppal", matches: 25, avgFirstInnings: 188.4, highScore: 286 },
  { venue: "Arun Jaitley Stadium", matches: 24, avgFirstInnings: 186.7, highScore: 266 },
  { venue: "Narendra Modi Stadium, Ahmedabad", matches: 28, avgFirstInnings: 183.1, highScore: 243 },
  { venue: "MA Chidambaram Stadium", matches: 27, avgFirstInnings: 172.8, highScore: 217 },
  {
    venue: "Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium, Lucknow",
    matches: 23,
    avgFirstInnings: 168.9,
    highScore: 235,
  },
];

export const PLAYER_ANALYTICS: PlayerStat[] = [
  { player: "Virat Kohli", canonicalId: "V Kohli", innings: 44, avgStrikeRate: 148.2, boundaryRate: "17.9%" },
  { player: "Suryakumar Yadav", canonicalId: "SA Yadav", innings: 41, avgStrikeRate: 171.6, boundaryRate: "23.4%" },
  { player: "Heinrich Klaasen", canonicalId: "H Klaasen", innings: 38, avgStrikeRate: 174.1, boundaryRate: "22.8%" },
  { player: "Travis Head", canonicalId: "TM Head", innings: 29, avgStrikeRate: 181.5, boundaryRate: "25.1%" },
  { player: "Rohit Sharma", canonicalId: "RG Sharma", innings: 42, avgStrikeRate: 144.8, boundaryRate: "19.2%" },
  { player: "Shubman Gill", canonicalId: "Shubman Gill", innings: 43, avgStrikeRate: 151.3, boundaryRate: "18.6%" },
  { player: "Tim David", canonicalId: "TH David", innings: 33, avgStrikeRate: 165.4, boundaryRate: "21.0%" },
  { player: "MS Dhoni", canonicalId: "MS Dhoni", innings: 31, avgStrikeRate: 168.9, boundaryRate: "20.5%" },
];

export interface SeasonScoringTrend {
  season: string;
  matches: number;
  meanFinalScore: number;
  medianFinalScore: number;
  maxFinalScore: number;
}

export const SEASON_SCORING_TRENDS: SeasonScoringTrend[] = [
  { season: "2023", matches: 73, meanFinalScore: 183.5, medianFinalScore: 185, maxFinalScore: 257 },
  { season: "2024", matches: 70, meanFinalScore: 190.1, medianFinalScore: 186, maxFinalScore: 287 },
  { season: "2025", matches: 72, meanFinalScore: 191.1, medianFinalScore: 196, maxFinalScore: 286 },
];

export interface WicketRemainingPoint {
  wicketsLost: number;
  matches: number;
  meanRemainingRunsAfter15: number;
}

export const WICKET_REMAINING_OVER15: WicketRemainingPoint[] = [
  { wicketsLost: 1, matches: 13, meanRemainingRunsAfter15: 60.8 },
  { wicketsLost: 2, matches: 29, meanRemainingRunsAfter15: 62.6 },
  { wicketsLost: 3, matches: 46, meanRemainingRunsAfter15: 62.2 },
  { wicketsLost: 4, matches: 57, meanRemainingRunsAfter15: 56.3 },
  { wicketsLost: 5, matches: 37, meanRemainingRunsAfter15: 51.9 },
  { wicketsLost: 6, matches: 17, meanRemainingRunsAfter15: 46.9 },
  { wicketsLost: 7, matches: 4, meanRemainingRunsAfter15: 32.0 },
  { wicketsLost: 8, matches: 7, meanRemainingRunsAfter15: 23.1 },
];

export const PHASE_RUN_RATES = [
  { phase: "Powerplay (Overs 1–6)", runRate: 8.41, shareNote: "Setting early platform" },
  { phase: "Middle Overs (Overs 7–15)", runRate: 8.87, shareNote: "Consolidation & acceleration" },
  { phase: "Death Overs (Overs 16–19)", runRate: 9.15, shareNote: "Cumulative RR peaking late" },
];

export const VERIFIED_MATCH_REPLAY_1527691 = {
  matchId: "1527691",
  date: "2026-04-11",
  battingTeam: "Chennai Super Kings",
  bowlingTeam: "Delhi Capitals",
  venue: "MA Chidambaram Stadium",
  actualFinalScore: 212,
  mlMae: 5.6,
  baselineMae: 16.33,
  points: [
    { over: 3, score: "27/0", baseline: 180.0, ml: 207.1, actual: 212 },
    { over: 6, score: "61/0", baseline: 203.3, ml: 212.9, actual: 212 },
    { over: 9, score: "77/1", baseline: 171.1, ml: 196.5, actual: 212 },
    { over: 12, score: "119/1", baseline: 198.3, ml: 212.2, actual: 212 },
    { over: 15, score: "160/1", baseline: 213.3, ml: 220.1, actual: 212 },
    { over: 17, score: "173/1", baseline: 203.5, ml: 208.5, actual: 212 },
    { over: 19, score: "197/2", baseline: 207.4, ml: 208.2, actual: 212 },
  ],
};

export interface ValidationRow {
  family: string;
  stage: string;
  features: number;
  meanMae: number;
  meanRmse: number;
  r2Rem: number;
  o6Mae: number;
  o10Mae: number;
  o15Mae: number;
  o19Mae: number;
  selected?: boolean;
}

export const VALIDATION_RESULTS: ValidationRow[] = [
  {
    family: "XGBoost Regressor",
    stage: "stage_2_curated_domain",
    features: 14,
    meanMae: 16.0,
    meanRmse: 21.69,
    r2Rem: 0.85,
    o6Mae: 20.3,
    o10Mae: 15.48,
    o15Mae: 9.67,
    o19Mae: 5.23,
    selected: true,
  },
  {
    family: "Linear Regression",
    stage: "stage_2_curated_domain",
    features: 14,
    meanMae: 16.79,
    meanRmse: 22.5,
    r2Rem: 0.839,
    o6Mae: 21.1,
    o10Mae: 16.4,
    o15Mae: 9.88,
    o19Mae: 7.39,
  },
  {
    family: "Random Forest",
    stage: "stage_2_curated_domain",
    features: 14,
    meanMae: 16.91,
    meanRmse: 22.79,
    r2Rem: 0.834,
    o6Mae: 21.2,
    o10Mae: 16.94,
    o15Mae: 10.78,
    o19Mae: 5.03,
  },
  {
    family: "KNN Regressor",
    stage: "stage_2_curated_domain",
    features: 14,
    meanMae: 17.22,
    meanRmse: 23.06,
    r2Rem: 0.831,
    o6Mae: 21.77,
    o10Mae: 16.22,
    o15Mae: 10.62,
    o19Mae: 9.56,
  },
  {
    family: "Run-Rate Baseline (CRR × 20)",
    stage: "none",
    features: 0,
    meanMae: 25.98,
    meanRmse: 37.61,
    r2Rem: 0.55,
    o6Mae: 29.98,
    o10Mae: 22.0,
    o15Mae: 14.48,
    o19Mae: 5.48,
  },
];

export const VALIDATION_OVER_MAE: Record<string, number> = {
  "1": 27.05,
  "2": 25.81,
  "3": 24.15,
  "4": 21.48,
  "5": 20.22,
  "6": 20.3,
  "7": 19.87,
  "8": 18.73,
  "9": 17.51,
  "10": 15.48,
  "11": 15.03,
  "12": 14.03,
  "13": 13.25,
  "14": 11.62,
  "15": 9.67,
  "16": 8.98,
  "17": 7.76,
  "18": 6.8,
  "19": 5.23,
};

export const HELD_OUT_2026_RESULTS = {
  modelVersion: "cricforecast-xgb-v1.3.0 (locked 2023–2025 fit)",
  productionVersion: "cricforecast-xgb-v1.3.0",
  archiveMatches: 1243,
  devMatches: 215,
  devRows: 4067,
  refitMatches: 286,
  refitRows: 5411,
  testMatches: 71,
  testRows: 1344,
  maeImprovement: 9.27,
  mlModel: {
    mae: 18.15,
    rmse: 24.27,
    r2Rem: 0.8234,
    r2Total: 0.5462,
    o6Mae: 24.19,
    o10Mae: 18.3,
    o15Mae: 12.06,
    o19Mae: 5.0,
    maeByOver: {
      "1": 26.97,
      "2": 27.06,
      "3": 25.95,
      "4": 23.96,
      "5": 25.49,
      "6": 24.19,
      "7": 23.57,
      "8": 21.73,
      "9": 19.24,
      "10": 18.3,
      "11": 17.0,
      "12": 16.38,
      "13": 15.13,
      "14": 13.81,
      "15": 12.06,
      "16": 10.6,
      "17": 9.63,
      "18": 8.03,
      "19": 5.0,
    } as Record<string, number>,
  },
  baseline: {
    mae: 27.42,
    rmse: 40.13,
    r2Rem: 0.5172,
    r2Total: -0.2407,
    maeByOver: {
      "1": 74.85,
      "2": 54.82,
      "3": 44.96,
      "4": 37.8,
      "5": 38.59,
      "6": 35.07,
      "7": 31.23,
      "8": 28.39,
      "9": 24.81,
      "10": 24.0,
      "11": 21.79,
      "12": 20.38,
      "13": 18.18,
      "14": 16.09,
      "15": 13.3,
      "16": 11.8,
      "17": 10.13,
      "18": 8.05,
      "19": 5.28,
    } as Record<string, number>,
  },
  phaseBreakdown: {
    powerplay: { label: "Powerplay (1–6)", rows: 426, mlMae: 25.6, baselineMae: 47.68 },
    middle: { label: "Middle (7–15)", rows: 639, mlMae: 17.47, baselineMae: 22.02 },
    death: { label: "Death (16–19)", rows: 279, mlMae: 8.35, baselineMae: 8.85 },
  },
};
