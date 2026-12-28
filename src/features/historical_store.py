"""Chronological historical lookup store for leak-free feature generation (Tasks 3.1-3.4)."""

from __future__ import annotations

import csv
from bisect import bisect_left
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

from src.data.normalise import UNKNOWN_BATTER, normalise_player, normalise_team, normalise_venue

PHASE_RANGES: dict[str, tuple[int, int]] = {
    "powerplay": (0, 5),
    "middle": (6, 14),
    "death": (15, 19),
}


def over_phase(over_number: int) -> str:
    """Map 0-indexed over_number (0..19) to powerplay, middle, or death."""
    if over_number <= 5:
        return "powerplay"
    if over_number <= 14:
        return "middle"
    return "death"


@dataclass(frozen=True)
class BatterInningsRecord:
    """One batter's appearance in a single match innings."""

    match_date: str
    match_id: str
    season: str
    runs: int
    balls: int
    dismissed: int
    pp_runs: int
    pp_balls: int
    mid_runs: int
    mid_balls: int
    death_runs: int
    death_balls: int


@dataclass(frozen=True)
class InningsOverSummary:
    """First-innings over-by-over summary for one eligible 20-over match."""

    match_date: str
    match_id: str
    season: str
    batting_team: str
    bowling_team: str
    venue: str
    final_score: int
    max_over: int
    # Per over (0..19) cumulative and remaining stats:
    # over_runs[k], over_wickets[k], over_bowler_runs[k], over_legal_balls[k]
    over_runs: tuple[int, ...]
    over_wickets: tuple[int, ...]
    over_bowler_runs: tuple[int, ...]
    over_legal_balls: tuple[int, ...]
    active_after_over: tuple[bool, ...]


def _is_eligible_first_innings(first_inn: list[dict[str, Any]]) -> bool:
    if not first_inn:
        return False
    if int(first_inn[0]["is_super_over"]) == 1:
        return False
    if int(first_inn[0]["allocated_overs"]) != 20:
        return False
    by_over: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for d in first_inn:
        by_over[int(d["over_number"])].append(d)
    total_wickets = sum(int(d["is_wicket"]) for d in first_inn)
    max_over = max(by_over)
    if total_wickets < 10:
        if max_over < 19:
            return False
        if sum(int(d["is_legal_ball"]) for d in by_over[19]) < 6:
            return False
    return True


class HistoricalStore:
    """Date-indexed historical store supporting strict ``match_date < cutoff_date`` queries."""

    def __init__(
        self,
        batter_records: dict[str, list[BatterInningsRecord]],
        innings_summaries: list[InningsOverSummary],
    ) -> None:
        self._batter_records: dict[str, list[BatterInningsRecord]] = {}
        self._batter_dates: dict[str, list[str]] = {}
        for name, recs in batter_records.items():
            ordered = sorted(recs, key=lambda r: (r.match_date, r.match_id))
            self._batter_records[name] = ordered
            self._batter_dates[name] = [r.match_date for r in ordered]

        self._innings: list[InningsOverSummary] = sorted(
            innings_summaries, key=lambda s: (s.match_date, s.match_id)
        )
        self._innings_dates: list[str] = [s.match_date for s in self._innings]

        self._by_batting_team: dict[str, list[InningsOverSummary]] = defaultdict(list)
        self._by_bowling_team: dict[str, list[InningsOverSummary]] = defaultdict(list)
        self._by_venue: dict[str, list[InningsOverSummary]] = defaultdict(list)
        for s in self._innings:
            self._by_batting_team[s.batting_team].append(s)
            self._by_bowling_team[s.bowling_team].append(s)
            self._by_venue[s.venue].append(s)

        self._batting_team_dates = {
            k: [s.match_date for s in v] for k, v in self._by_batting_team.items()
        }
        self._bowling_team_dates = {
            k: [s.match_date for s in v] for k, v in self._by_bowling_team.items()
        }
        self._venue_dates = {
            k: [s.match_date for s in v] for k, v in self._by_venue.items()
        }

    @classmethod
    def from_deliveries(cls, deliveries: Iterable[dict[str, Any]]) -> "HistoricalStore":
        """Build HistoricalStore from parsed delivery rows."""
        by_match_innings: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
        for row in deliveries:
            by_match_innings[(str(row["match_id"]), int(row["innings_number"]))].append(row)

        batter_records: dict[str, list[BatterInningsRecord]] = defaultdict(list)
        innings_summaries: list[InningsOverSummary] = []

        for (match_id, innings_num), rows in by_match_innings.items():
            rows.sort(key=lambda d: (int(d["over_number"]), int(d["ball_in_over"])))
            first = rows[0]
            match_date = str(first["match_date"])
            season = str(first["season"])

            # Batter innings records across all non-super-over innings
            if int(first["is_super_over"]) == 0:
                b_stats: dict[str, dict[str, int]] = defaultdict(
                    lambda: {
                        "runs": 0,
                        "balls": 0,
                        "dismissed": 0,
                        "pp_runs": 0,
                        "pp_balls": 0,
                        "mid_runs": 0,
                        "mid_balls": 0,
                        "death_runs": 0,
                        "death_balls": 0,
                    }
                )
                for d in rows:
                    batter = normalise_player(str(d["batter"]))
                    non_striker = normalise_player(str(d["non_striker"]))
                    _ = b_stats[non_striker]
                    st = b_stats[batter]
                    runs_bat = int(d["runs_batter"])
                    ball_inc = 1 if int(d["wides"]) == 0 else 0
                    st["runs"] += runs_bat
                    st["balls"] += ball_inc
                    ph = over_phase(int(d["over_number"]))
                    if ph == "powerplay":
                        st["pp_runs"] += runs_bat
                        st["pp_balls"] += ball_inc
                    elif ph == "middle":
                        st["mid_runs"] += runs_bat
                        st["mid_balls"] += ball_inc
                    else:
                        st["death_runs"] += runs_bat
                        st["death_balls"] += ball_inc

                    if int(d["is_wicket"]) > 0 and str(d.get("player_out") or "").strip():
                        out_name = normalise_player(str(d["player_out"]))
                        b_stats[out_name]["dismissed"] = 1

                for b_name, st in b_stats.items():
                    if b_name == UNKNOWN_BATTER:
                        continue
                    batter_records[b_name].append(
                        BatterInningsRecord(
                            match_date=match_date,
                            match_id=match_id,
                            season=season,
                            **st,
                        )
                    )

            # First-innings team, bowling, and venue summaries (eligible 20-over matches only)
            if innings_num == 1 and _is_eligible_first_innings(rows):
                over_runs = [0] * 20
                over_wickets = [0] * 20
                over_bowler_runs = [0] * 20
                over_legal_balls = [0] * 20
                max_over = 0

                for d in rows:
                    ov = int(d["over_number"])
                    if ov > max_over:
                        max_over = ov
                    if 0 <= ov < 20:
                        over_runs[ov] += int(d["runs_total"])
                        over_wickets[ov] += int(d["is_wicket"])
                        # Bowler-attributable runs exclude byes and legbyes
                        bowler_runs = int(d["runs_total"]) - int(d["byes"]) - int(d["legbyes"])
                        over_bowler_runs[ov] += bowler_runs
                        over_legal_balls[ov] += int(d["is_legal_ball"])

                cum_wickets = 0
                active_after = [False] * 20
                for ov in range(20):
                    cum_wickets += over_wickets[ov]
                    active_after[ov] = ov < max_over and cum_wickets < 10

                innings_penalty = int(first.get("innings_penalty_runs", 0) or 0)
                final_score = sum(over_runs) + innings_penalty

                innings_summaries.append(
                    InningsOverSummary(
                        match_date=match_date,
                        match_id=match_id,
                        season=season,
                        batting_team=normalise_team(str(first["batting_team"])),
                        bowling_team=normalise_team(str(first["bowling_team"])),
                        venue=normalise_venue(str(first["venue"])),
                        final_score=final_score,
                        max_over=max_over,
                        over_runs=tuple(over_runs),
                        over_wickets=tuple(over_wickets),
                        over_bowler_runs=tuple(over_bowler_runs),
                        over_legal_balls=tuple(over_legal_balls),
                        active_after_over=tuple(active_after),
                    )
                )

        return cls(batter_records=batter_records, innings_summaries=innings_summaries)

    @classmethod
    def from_csv(cls, deliveries_csv: Path) -> "HistoricalStore":
        """Load HistoricalStore from all_deliveries.csv."""
        with deliveries_csv.open("r", newline="", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            return cls.from_deliveries(reader)

    def batter_history_before(self, batter: str, cutoff_date: str) -> list[BatterInningsRecord]:
        """Return all prior innings for batter strictly before cutoff_date."""
        name = normalise_player(batter)
        if name == UNKNOWN_BATTER:
            return []
        dates = self._batter_dates.get(name)
        if not dates:
            return []
        idx = bisect_left(dates, cutoff_date)
        return self._batter_records[name][:idx]

    def league_innings_before(self, cutoff_date: str) -> list[InningsOverSummary]:
        """Return all eligible first-innings summaries strictly before cutoff_date."""
        idx = bisect_left(self._innings_dates, cutoff_date)
        return self._innings[:idx]

    def batting_team_history_before(
        self, team: str, cutoff_date: str
    ) -> list[InningsOverSummary]:
        """Return prior first-innings summaries for batting team before cutoff_date."""
        canon = normalise_team(team)
        dates = self._batting_team_dates.get(canon)
        if not dates:
            return []
        idx = bisect_left(dates, cutoff_date)
        return self._by_batting_team[canon][:idx]

    def bowling_team_history_before(
        self, team: str, cutoff_date: str
    ) -> list[InningsOverSummary]:
        """Return prior first-innings summaries for bowling team before cutoff_date."""
        canon = normalise_team(team)
        dates = self._bowling_team_dates.get(canon)
        if not dates:
            return []
        idx = bisect_left(dates, cutoff_date)
        return self._by_bowling_team[canon][:idx]

    def venue_history_before(self, venue: str, cutoff_date: str) -> list[InningsOverSummary]:
        """Return prior first-innings summaries at venue before cutoff_date."""
        canon = normalise_venue(venue)
        dates = self._venue_dates.get(canon)
        if not dates:
            return []
        idx = bisect_left(dates, cutoff_date)
        return self._by_venue[canon][:idx]
