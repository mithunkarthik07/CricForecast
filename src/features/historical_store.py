"""Chronological historical lookup store for leak-free feature generation."""

from __future__ import annotations

import csv
from bisect import bisect_left
from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from src.data.normalise import UNKNOWN_BATTER, normalise_player, normalise_team, normalise_venue

PHASE_RANGES: dict[str, tuple[int, int]] = {
    "powerplay": (0, 5),
    "middle": (6, 14),
    "death": (15, 19),
}
SETTLED_BALL_THRESHOLD = 10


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
    early_runs: int = 0
    early_balls: int = 0
    settled_runs: int = 0
    settled_balls: int = 0
    death_settled_runs: int = 0
    death_settled_balls: int = 0
    early_dismissed: int = 0
    settled_dismissed: int = 0


@dataclass(frozen=True)
class PartnershipRecord:
    """One batting-pair stand within a single match innings."""

    match_date: str
    match_id: str
    batting_team: str
    runs: int
    balls: int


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
    cum_wickets_after_over: tuple[int, ...] = (0,) * 20
    post_wicket_runs: int = 0
    post_wicket_overs: int = 0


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
        partnership_records: dict[tuple[str, str], list[PartnershipRecord]] | None = None,
    ) -> None:
        self._batter_records: dict[str, list[BatterInningsRecord]] = {}
        self._batter_dates: dict[str, list[str]] = {}
        for name, recs in batter_records.items():
            ordered = sorted(recs, key=lambda r: (r.match_date, r.match_id))
            self._batter_records[name] = ordered
            self._batter_dates[name] = [r.match_date for r in ordered]

        self._partnership_records: dict[tuple[str, str], list[PartnershipRecord]] = {}
        self._partnership_dates: dict[tuple[str, str], list[str]] = {}
        for pair_key, recs in (partnership_records or {}).items():
            ordered_p = sorted(recs, key=lambda r: (r.match_date, r.match_id))
            self._partnership_records[pair_key] = ordered_p
            self._partnership_dates[pair_key] = [r.match_date for r in ordered_p]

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
    def from_deliveries(cls, deliveries: Iterable[dict[str, Any]]) -> HistoricalStore:
        """Build HistoricalStore from parsed delivery rows."""
        by_match_innings: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
        for row in deliveries:
            by_match_innings[(str(row["match_id"]), int(row["innings_number"]))].append(row)

        batter_records: dict[str, list[BatterInningsRecord]] = defaultdict(list)
        partnership_records: dict[tuple[str, str], list[PartnershipRecord]] = defaultdict(list)
        innings_summaries: list[InningsOverSummary] = []

        for (match_id, innings_num), rows in by_match_innings.items():
            rows.sort(key=lambda d: (int(d["over_number"]), int(d["ball_in_over"])))
            first = rows[0]
            match_date = str(first["match_date"])
            season = str(first["season"])
            batting_team = normalise_team(str(first["batting_team"]))

            # Batter & partnership records across all non-super-over innings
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
                        "early_runs": 0,
                        "early_balls": 0,
                        "settled_runs": 0,
                        "settled_balls": 0,
                        "death_settled_runs": 0,
                        "death_settled_balls": 0,
                        "early_dismissed": 0,
                        "settled_dismissed": 0,
                    }
                )
                pair_stats: dict[tuple[str, str], dict[str, int]] = defaultdict(
                    lambda: {"runs": 0, "balls": 0}
                )

                for d in rows:
                    batter = normalise_player(str(d["batter"]))
                    non_striker = normalise_player(str(d["non_striker"]))
                    _ = b_stats[non_striker]
                    st = b_stats[batter]
                    runs_bat = int(d["runs_batter"])
                    runs_tot = int(d["runs_total"])
                    ball_inc = 1 if int(d["wides"]) == 0 else 0

                    prev_balls = st["balls"]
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

                    # Track early (<= 10 balls) vs settled (> 10 balls) acceleration
                    if prev_balls < SETTLED_BALL_THRESHOLD:
                        st["early_runs"] += runs_bat
                        st["early_balls"] += ball_inc
                    else:
                        st["settled_runs"] += runs_bat
                        st["settled_balls"] += ball_inc
                        if ph == "death":
                            st["death_settled_runs"] += runs_bat
                            st["death_settled_balls"] += ball_inc

                    if batter != UNKNOWN_BATTER and non_striker != UNKNOWN_BATTER:
                        pair_key = (
                            (batter, non_striker) if batter <= non_striker else (non_striker, batter)
                        )
                        pair_stats[pair_key]["runs"] += runs_tot
                        pair_stats[pair_key]["balls"] += int(d["is_legal_ball"])

                    if int(d["is_wicket"]) > 0 and str(d.get("player_out") or "").strip():
                        out_name = normalise_player(str(d["player_out"]))
                        out_st = b_stats[out_name]
                        out_st["dismissed"] = 1
                        if out_st["balls"] <= SETTLED_BALL_THRESHOLD:
                            out_st["early_dismissed"] = 1
                        else:
                            out_st["settled_dismissed"] = 1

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

                for pair_key, pst in pair_stats.items():
                    if pst["balls"] > 0 or pst["runs"] > 0:
                        partnership_records[pair_key].append(
                            PartnershipRecord(
                                match_date=match_date,
                                match_id=match_id,
                                batting_team=batting_team,
                                runs=pst["runs"],
                                balls=pst["balls"],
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
                cum_wickets_after = [0] * 20
                for ov in range(20):
                    cum_wickets += over_wickets[ov]
                    cum_wickets_after[ov] = cum_wickets
                    active_after[ov] = ov < max_over and cum_wickets < 10

                # Track post-wicket recovery scoring in overs immediately following a wicket
                post_wicket_runs = 0
                post_wicket_overs = 0
                for ov in range(1, max_over + 1):
                    prev_wkt = over_wickets[ov - 1] > 0 or (ov >= 2 and over_wickets[ov - 2] > 0)
                    if prev_wkt and over_legal_balls[ov] > 0:
                        post_wicket_runs += over_runs[ov]
                        post_wicket_overs += 1

                innings_penalty = int(first.get("innings_penalty_runs", 0) or 0)
                final_score = sum(over_runs) + innings_penalty

                innings_summaries.append(
                    InningsOverSummary(
                        match_date=match_date,
                        match_id=match_id,
                        season=season,
                        batting_team=batting_team,
                        bowling_team=normalise_team(str(first["bowling_team"])),
                        venue=normalise_venue(str(first["venue"])),
                        final_score=final_score,
                        max_over=max_over,
                        over_runs=tuple(over_runs),
                        over_wickets=tuple(over_wickets),
                        over_bowler_runs=tuple(over_bowler_runs),
                        over_legal_balls=tuple(over_legal_balls),
                        active_after_over=tuple(active_after),
                        cum_wickets_after_over=tuple(cum_wickets_after),
                        post_wicket_runs=post_wicket_runs,
                        post_wicket_overs=post_wicket_overs,
                    )
                )

        return cls(
            batter_records=batter_records,
            innings_summaries=innings_summaries,
            partnership_records=partnership_records,
        )

    @classmethod
    def from_csv(cls, deliveries_csv: Path) -> HistoricalStore:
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

    def partnership_history_before(
        self, batter_a: str, batter_b: str, cutoff_date: str
    ) -> list[PartnershipRecord]:
        """Return prior partnership records for a pair strictly before cutoff_date."""
        name_a = normalise_player(batter_a)
        name_b = normalise_player(batter_b)
        if name_a == UNKNOWN_BATTER or name_b == UNKNOWN_BATTER or name_a == name_b:
            return []
        pair_key = (name_a, name_b) if name_a <= name_b else (name_b, name_a)
        dates = self._partnership_dates.get(pair_key)
        if not dates:
            return []
        idx = bisect_left(dates, cutoff_date)
        return self._partnership_records[pair_key][:idx]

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
