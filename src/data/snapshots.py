"""First-innings eligibility, over-end snapshot builder, and exclusions (Tasks 2.3-2.7)."""

from __future__ import annotations

import csv
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from src.data.normalise import UNKNOWN_BATTER

SNAPSHOT_COLUMNS: tuple[str, ...] = (
    "match_id",
    "match_date",
    "season",
    "batting_team",
    "bowling_team",
    "venue",
    "overs_completed",
    "current_score",
    "wickets_lost",
    "batter_a",
    "runs_a",
    "balls_a",
    "batter_b",
    "runs_b",
    "balls_b",
    "last_5_runs",
    "last_5_wickets",
    "final_score",
    "remaining_runs",
)

EXCLUSION_COLUMNS: tuple[str, ...] = (
    "match_id",
    "match_date",
    "season",
    "reason",
    "detail",
)

DEVELOPMENT_SEASONS = frozenset({"2023", "2024", "2025"})


@dataclass(frozen=True)
class ExclusionRecord:
    """Record of a match excluded from first-innings over snapshots."""

    match_id: str
    match_date: str
    season: str
    reason: str
    detail: str


@dataclass(frozen=True)
class UnusualOverFlag:
    """Flag for an over whose legal ball count differs from 6 before innings end."""

    match_id: str
    season: str
    over_number: int
    legal_balls: int
    total_deliveries: int


def evaluate_first_innings_eligibility(
    match_deliveries: list[dict[str, Any]],
) -> tuple[bool, str, str]:
    """Check whether a match's first innings is an eligible 20-over regulation innings."""
    if not match_deliveries:
        return False, "no_deliveries", "Match has no delivery rows"

    first_inn = [d for d in match_deliveries if int(d["innings_number"]) == 1]
    if not first_inn:
        return False, "no_first_innings", "Match has no first innings"

    sample = first_inn[0]
    if int(sample["is_super_over"]) == 1:
        return False, "super_over_first_innings", "First innings is a super over"

    allocated_overs = int(sample["allocated_overs"])
    if allocated_overs != 20:
        return (
            False,
            "reduced_first_innings_allocation",
            f"Allocated overs={allocated_overs}",
        )

    over_groups: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for d in first_inn:
        over_groups[int(d["over_number"])].append(d)

    total_wickets = sum(int(d["is_wicket"]) for d in first_inn)
    max_over = max(over_groups)

    if total_wickets < 10:
        if max_over < 19:
            return (
                False,
                "incomplete_first_innings",
                f"Ended at over {max_over + 1} with {total_wickets} wickets",
            )
        final_over_legal = sum(int(d["is_legal_ball"]) for d in over_groups[19])
        if final_over_legal < 6:
            return (
                False,
                "incomplete_first_innings",
                f"20th over incomplete ({final_over_legal} legal balls, {total_wickets} wickets)",
            )

    return True, "eligible", ""


def _resolve_end_of_over_pair(
    last_delivery: dict[str, Any],
    batter_runs: dict[str, int],
    batter_balls: dict[str, int],
) -> tuple[tuple[str, int, int], tuple[str, int, int]]:
    """Determine (batter_a, runs_a, balls_a), (batter_b, runs_b, balls_b) without lookahead."""
    striker = str(last_delivery["batter"])
    non_striker = str(last_delivery["non_striker"])
    player_out = str(last_delivery.get("player_out") or "").strip()

    pair = [striker, non_striker]
    if player_out:
        if player_out == pair[0]:
            pair[0] = UNKNOWN_BATTER
        elif player_out == pair[1]:
            pair[1] = UNKNOWN_BATTER

    if pair[0] == pair[1] and pair[0] != UNKNOWN_BATTER:
        pair[1] = UNKNOWN_BATTER

    entries: list[tuple[str, int, int]] = []
    for name in pair:
        if name == UNKNOWN_BATTER:
            entries.append((UNKNOWN_BATTER, 0, 0))
        else:
            entries.append((name, batter_runs[name], batter_balls[name]))

    entries.sort(key=lambda item: (1 if item[0] == UNKNOWN_BATTER else 0, item[0]))
    return entries[0], entries[1]


def build_over_snapshots(
    deliveries: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[ExclusionRecord], list[UnusualOverFlag]]:
    """Build over-end snapshots (overs 1-19) for all eligible regulation first innings."""
    by_match: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in deliveries:
        by_match[str(row["match_id"])].append(row)

    snapshots: list[dict[str, Any]] = []
    exclusions: list[ExclusionRecord] = []
    unusual_overs: list[UnusualOverFlag] = []

    for match_id, match_rows in by_match.items():
        first_row = match_rows[0]
        match_date = str(first_row["match_date"])
        season = str(first_row["season"])

        eligible, reason, detail = evaluate_first_innings_eligibility(match_rows)
        if not eligible:
            exclusions.append(
                ExclusionRecord(
                    match_id=match_id,
                    match_date=match_date,
                    season=season,
                    reason=reason,
                    detail=detail,
                )
            )
            continue

        first_inn = [d for d in match_rows if int(d["innings_number"]) == 1]
        first_inn.sort(key=lambda d: (int(d["over_number"]), int(d["ball_in_over"])))

        innings_penalty = int(first_inn[0].get("innings_penalty_runs", 0) or 0)
        final_score = sum(int(d["runs_total"]) for d in first_inn) + innings_penalty

        over_groups: dict[int, list[dict[str, Any]]] = defaultdict(list)
        for d in first_inn:
            over_groups[int(d["over_number"])].append(d)

        max_over = max(over_groups)
        total_wickets_in_innings = sum(int(d["is_wicket"]) for d in first_inn)

        batter_runs: dict[str, int] = defaultdict(int)
        batter_balls: dict[str, int] = defaultdict(int)
        over_runs_history: list[int] = []
        over_wickets_history: list[int] = []
        cumulative_score = 0
        cumulative_wickets = 0

        for over_num in sorted(over_groups):
            ov_deliveries = over_groups[over_num]
            ov_runs = 0
            ov_wickets = 0
            ov_legal_balls = 0

            for d in ov_deliveries:
                runs_total = int(d["runs_total"])
                runs_batter = int(d["runs_batter"])
                wides = int(d["wides"])
                is_legal = int(d["is_legal_ball"])
                is_wicket = int(d["is_wicket"])

                ov_runs += runs_total
                ov_wickets += is_wicket
                ov_legal_balls += is_legal

                batter_name = str(d["batter"])
                batter_runs[batter_name] += runs_batter
                if wides == 0:
                    batter_balls[batter_name] += 1

            is_final_all_out_over = over_num == max_over and total_wickets_in_innings == 10
            if ov_legal_balls != 6 and not is_final_all_out_over:
                unusual_overs.append(
                    UnusualOverFlag(
                        match_id=match_id,
                        season=season,
                        over_number=over_num + 1,
                        legal_balls=ov_legal_balls,
                        total_deliveries=len(ov_deliveries),
                    )
                )

            cumulative_score += ov_runs
            cumulative_wickets += ov_wickets
            over_runs_history.append(ov_runs)
            over_wickets_history.append(ov_wickets)

            overs_completed = over_num + 1
            if overs_completed > 19:
                continue
            if cumulative_wickets >= 10:
                continue

            (batter_a, runs_a, balls_a), (batter_b, runs_b, balls_b) = _resolve_end_of_over_pair(
                ov_deliveries[-1], batter_runs, batter_balls
            )

            snapshots.append(
                {
                    "match_id": match_id,
                    "match_date": match_date,
                    "season": season,
                    "batting_team": first_inn[0]["batting_team"],
                    "bowling_team": first_inn[0]["bowling_team"],
                    "venue": first_inn[0]["venue"],
                    "overs_completed": overs_completed,
                    "current_score": cumulative_score,
                    "wickets_lost": cumulative_wickets,
                    "batter_a": batter_a,
                    "runs_a": runs_a,
                    "balls_a": balls_a,
                    "batter_b": batter_b,
                    "runs_b": runs_b,
                    "balls_b": balls_b,
                    "last_5_runs": sum(over_runs_history[-5:]),
                    "last_5_wickets": sum(over_wickets_history[-5:]),
                    "final_score": final_score,
                    "remaining_runs": final_score - cumulative_score,
                }
            )

    snapshots.sort(
        key=lambda r: (
            str(r["season"]),
            str(r["match_date"]),
            int(r["match_id"]) if str(r["match_id"]).isdigit() else str(r["match_id"]),
            int(r["overs_completed"]),
        )
    )
    return snapshots, exclusions, unusual_overs


def filter_development_snapshots(
    snapshots: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Return development-only snapshots (seasons 2023-2025), excluding 2026."""
    return [row for row in snapshots if str(row["season"]) in DEVELOPMENT_SEASONS]


def write_snapshots_csv(rows: list[dict[str, Any]], output_path: Path) -> None:
    """Write over snapshots to CSV."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=SNAPSHOT_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def write_exclusions_csv(records: list[ExclusionRecord], output_path: Path) -> None:
    """Write exclusion records to CSV."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=EXCLUSION_COLUMNS)
        writer.writeheader()
        for rec in records:
            writer.writerow(
                {
                    "match_id": rec.match_id,
                    "match_date": rec.match_date,
                    "season": rec.season,
                    "reason": rec.reason,
                    "detail": rec.detail,
                }
            )
