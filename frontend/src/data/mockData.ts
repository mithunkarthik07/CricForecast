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
  { venue: "Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium, Lucknow", matches: 23, avgFirstInnings: 168.9, highScore: 235 },
];

export const PLAYER_ANALYTICS: PlayerStat[] = [
  { player: "Virat Kohli", innings: 44, avgStrikeRate: 148.2, boundaryRate: "17.9%" },
  { player: "Suryakumar Yadav", innings: 41, avgStrikeRate: 171.6, boundaryRate: "23.4%" },
  { player: "Heinrich Klaasen", innings: 38, avgStrikeRate: 174.1, boundaryRate: "22.8%" },
  { player: "Travis Head", innings: 29, avgStrikeRate: 181.5, boundaryRate: "25.1%" },
  { player: "Rohit Sharma", innings: 42, avgStrikeRate: 144.8, boundaryRate: "19.2%" },
  { player: "Shubman Gill", innings: 43, avgStrikeRate: 151.3, boundaryRate: "18.6%" },
  { player: "Tim David", innings: 33, avgStrikeRate: 165.4, boundaryRate: "21.0%" },
  { player: "MS Dhoni", innings: 31, avgStrikeRate: 168.9, boundaryRate: "20.5%" },
];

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

export const HELD_OUT_2026_RESULTS = {
  modelVersion: "cricforecast-xgb-v1.3.0 (locked 2023–2025 fit)",
  testMatches: 71,
  testRows: 1344,
  mlModel: {
    mae: 18.15,
    rmse: 24.27,
    r2Rem: 0.8234,
    r2Total: 0.5462,
    o6Mae: 24.19,
    o10Mae: 18.3,
    o15Mae: 12.06,
    o19Mae: 5.0,
  },
  baseline: {
    mae: 27.42,
    rmse: 40.13,
    r2Rem: 0.5172,
    r2Total: -0.2407,
  },
};
