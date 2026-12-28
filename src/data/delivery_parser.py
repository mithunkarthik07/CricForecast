"""Reusable Cricsheet delivery parser and archive metadata helpers (Tasks 2.1, 2.2, 2.4)."""

from __future__ import annotations

import csv
import hashlib
import json
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from src.data.normalise import normalise_player, normalise_team, normalise_venue

DELIVERY_COLUMNS: tuple[str, ...] = (
    "match_id",
    "match_date",
    "season",
    "venue",
    "venue_raw",
    "allocated_overs",
    "innings_number",
    "is_super_over",
    "batting_team",
    "batting_team_raw",
    "bowling_team",
    "bowling_team_raw",
    "over_number",
    "ball_in_over",
    "legal_ball_in_over",
    "batter",
    "batter_id",
    "non_striker",
    "non_striker_id",
    "bowler",
    "bowler_id",
    "runs_batter",
    "runs_extras",
    "runs_total",
    "wides",
    "noballs",
    "byes",
    "legbyes",
    "penalty_runs",
    "innings_penalty_runs",
    "is_legal_ball",
    "is_wicket",
    "wicket_kind",
    "player_out",
    "player_out_id",
)


@dataclass(frozen=True)
class ArchiveMetadata:
    """Checksum, counts, and date range for a raw Cricsheet ZIP archive."""

    path: str
    sha256: str
    size_bytes: int
    match_count: int
    min_date: str
    max_date: str
    seasons: tuple[str, ...]


def compute_sha256(path: Path) -> str:
    """Return uppercase SHA-256 hex digest of a file."""
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def compute_archive_metadata(zip_path: Path) -> ArchiveMetadata:
    """Compute SHA-256, match count, date range, and seasons for a Cricsheet ZIP."""
    dates: list[str] = []
    seasons: set[str] = set()
    match_count = 0

    with zipfile.ZipFile(zip_path, "r") as zf:
        for name in sorted(n for n in zf.namelist() if n.endswith(".json")):
            data = json.loads(zf.read(name).decode("utf-8"))
            info = data.get("info", {})
            match_dates = info.get("dates") or []
            if match_dates:
                dates.append(str(match_dates[0]))
            season = str(info.get("season", "")).strip()
            if season:
                seasons.add(season)
            match_count += 1

    return ArchiveMetadata(
        path=zip_path.as_posix(),
        sha256=compute_sha256(zip_path),
        size_bytes=zip_path.stat().st_size,
        match_count=match_count,
        min_date=min(dates) if dates else "",
        max_date=max(dates) if dates else "",
        seasons=tuple(sorted(seasons)),
    )


def _sum_innings_penalty(innings_obj: dict[str, Any]) -> int:
    penalty = innings_obj.get("penalty_runs")
    if not isinstance(penalty, dict):
        return 0
    return int(penalty.get("pre", 0) or 0) + int(penalty.get("post", 0) or 0)


def parse_match_deliveries(match_id: str, data: dict[str, Any]) -> list[dict[str, Any]]:
    """Parse one Cricsheet match JSON dict into ordered delivery rows."""
    info = data.get("info", {})
    dates = info.get("dates") or [""]
    match_date = str(dates[0])
    season = str(info.get("season", "")).strip()
    venue_raw = str(info.get("venue", "")).strip()
    venue = normalise_venue(venue_raw)
    allocated_overs = int(info.get("overs", 20) or 20)
    teams = [str(t) for t in info.get("teams", [])]
    registry: dict[str, str] = info.get("registry", {}).get("people", {}) or {}

    rows: list[dict[str, Any]] = []
    for innings_idx, innings_obj in enumerate(data.get("innings", []), start=1):
        batting_raw = str(innings_obj.get("team", "")).strip()
        batting_team = normalise_team(batting_raw)
        bowling_candidates = [t for t in teams if t != batting_raw]
        bowling_raw = bowling_candidates[0] if bowling_candidates else ""
        bowling_team = normalise_team(bowling_raw) if bowling_raw else ""

        is_super_over = bool(innings_obj.get("super_over", False))
        innings_penalty_runs = _sum_innings_penalty(innings_obj)

        for over_obj in innings_obj.get("overs", []):
            over_number = int(over_obj.get("over", 0))
            legal_counter = 0

            for ball_idx, delivery in enumerate(over_obj.get("deliveries", []), start=1):
                extras = delivery.get("extras", {}) or {}
                wides = int(extras.get("wides", 0) or 0)
                noballs = int(extras.get("noballs", 0) or 0)
                byes = int(extras.get("byes", 0) or 0)
                legbyes = int(extras.get("legbyes", 0) or 0)
                penalty_runs = int(extras.get("penalty", 0) or 0)

                is_legal_ball = wides == 0 and noballs == 0
                if is_legal_ball:
                    legal_counter += 1
                    legal_ball_in_over = legal_counter
                else:
                    legal_ball_in_over = 0

                runs = delivery.get("runs", {}) or {}
                runs_batter = int(runs.get("batter", 0) or 0)
                runs_extras = int(runs.get("extras", 0) or 0)
                runs_total = int(runs.get("total", runs_batter + runs_extras) or 0)

                batter_raw = str(delivery.get("batter", "")).strip()
                non_striker_raw = str(delivery.get("non_striker", "")).strip()
                bowler_raw = str(delivery.get("bowler", "")).strip()

                wickets = delivery.get("wickets", []) or []
                legit_wickets = [
                    w for w in wickets if str(w.get("kind", "")).strip().lower() != "retired hurt"
                ]
                first_event = wickets[0] if wickets else {}
                wicket_kind = str(first_event.get("kind", "")).strip()
                player_out_raw = str(first_event.get("player_out", "")).strip()
                player_out = normalise_player(player_out_raw) if player_out_raw else ""

                rows.append(
                    {
                        "match_id": match_id,
                        "match_date": match_date,
                        "season": season,
                        "venue": venue,
                        "venue_raw": venue_raw,
                        "allocated_overs": allocated_overs,
                        "innings_number": innings_idx,
                        "is_super_over": int(is_super_over),
                        "batting_team": batting_team,
                        "batting_team_raw": batting_raw,
                        "bowling_team": bowling_team,
                        "bowling_team_raw": bowling_raw,
                        "over_number": over_number,
                        "ball_in_over": ball_idx,
                        "legal_ball_in_over": legal_ball_in_over,
                        "batter": normalise_player(batter_raw),
                        "batter_id": str(registry.get(batter_raw, "")),
                        "non_striker": normalise_player(non_striker_raw),
                        "non_striker_id": str(registry.get(non_striker_raw, "")),
                        "bowler": normalise_player(bowler_raw),
                        "bowler_id": str(registry.get(bowler_raw, "")),
                        "runs_batter": runs_batter,
                        "runs_extras": runs_extras,
                        "runs_total": runs_total,
                        "wides": wides,
                        "noballs": noballs,
                        "byes": byes,
                        "legbyes": legbyes,
                        "penalty_runs": penalty_runs,
                        "innings_penalty_runs": innings_penalty_runs,
                        "is_legal_ball": int(is_legal_ball),
                        "is_wicket": len(legit_wickets),
                        "wicket_kind": wicket_kind,
                        "player_out": player_out,
                        "player_out_id": str(registry.get(player_out_raw, "")) if player_out_raw else "",
                    }
                )

    return rows


def parse_zip_deliveries(zip_path: Path) -> tuple[list[dict[str, Any]], set[str]]:
    """Parse all JSON match files in zip_path in deterministic chronological order."""
    match_entries: list[tuple[str, str, dict[str, Any]]] = []
    match_ids: set[str] = set()

    with zipfile.ZipFile(zip_path, "r") as zf:
        for name in sorted(n for n in zf.namelist() if n.endswith(".json")):
            match_id = Path(name).stem
            match_ids.add(match_id)
            data = json.loads(zf.read(name).decode("utf-8"))
            dates = data.get("info", {}).get("dates") or [""]
            match_entries.append((str(dates[0]), match_id, data))

    match_entries.sort(key=lambda item: (item[0], int(item[1]) if item[1].isdigit() else item[1]))

    deliveries: list[dict[str, Any]] = []
    for _, match_id, data in match_entries:
        deliveries.extend(parse_match_deliveries(match_id, data))

    return deliveries, match_ids


def reconcile_archive_ids(parsed_ids: set[str], zip_path: Path) -> None:
    """Verify parsed match IDs exactly match the JSON entries in zip_path."""
    with zipfile.ZipFile(zip_path, "r") as zf:
        zip_ids = {Path(n).stem for n in zf.namelist() if n.endswith(".json")}
    missing = sorted(zip_ids - parsed_ids)
    extra = sorted(parsed_ids - zip_ids)
    if missing or extra:
        raise ValueError(
            f"Match ID reconciliation failed for {zip_path.name}: "
            f"missing={missing[:5]}, extra={extra[:5]}"
        )


def write_deliveries_csv(rows: list[dict[str, Any]], output_path: Path) -> None:
    """Write delivery rows to CSV with fixed column ordering."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=DELIVERY_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)
