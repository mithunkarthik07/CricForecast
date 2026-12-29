"""Shared feature engineering function for training and live prediction."""

from __future__ import annotations

import math
from collections.abc import Mapping
from typing import Any

from src.data.normalise import UNKNOWN_BATTER, normalise_player
from src.features.historical_store import (
    SETTLED_BALL_THRESHOLD,
    BatterInningsRecord,
    HistoricalStore,
    InningsOverSummary,
)

DEFAULT_BATTER_AVG = 25.0
DEFAULT_BATTER_SR = 130.0
DEFAULT_PHASE_SR: dict[str, float] = {
    "powerplay": 128.0,
    "middle": 126.0,
    "death": 152.0,
}
DEFAULT_DISMISSAL_PROB = 0.65
DEFAULT_LEAGUE_FIRST_INNINGS_TOTAL = 175.0
DEFAULT_LEAGUE_RUN_RATE_PER_OVER = 8.75
DEFAULT_LEAGUE_WICKETS_PER_OVER = 0.30
DEFAULT_LEAGUE_ECONOMY = 8.50
DEFAULT_PARTNERSHIP_CONTRIB = 28.0
DEFAULT_VENUE_REM_STD = 22.0
MIN_PHASE_BALLS = 12
MIN_PARTNERSHIP_BALLS = 18
MIN_PARTNERSHIP_STANDS = 2
MIN_TEAM_SAMPLE = 3
MIN_VENUE_SAMPLE = 3
SETTLED_RUN_THRESHOLD = 15

FEATURE_COLUMNS: tuple[str, ...] = (
    # Match state
    "overs_completed",
    "current_score",
    "wickets_lost",
    "wickets_in_hand",
    "balls_left",
    "current_run_rate",
    "run_rate_projection",
    "last_5_runs",
    "last_5_wickets",
    "recent_run_rate",
    # Live batter state (canonicalised pair)
    "runs_a",
    "balls_a",
    "live_sr_a",
    "runs_b",
    "balls_b",
    "live_sr_b",
    "pair_runs",
    "pair_balls",
    # Prior batter career & phase performance
    "batter_a_prior_avg",
    "batter_a_prior_sr",
    "batter_a_phase_sr",
    "batter_a_prior_innings",
    "batter_a_prior_balls",
    "batter_b_prior_avg",
    "batter_b_prior_sr",
    "batter_b_phase_sr",
    "batter_b_prior_innings",
    "batter_b_prior_balls",
    # Batter recent form over last 5 & 10 appearances
    "batter_a_form5_runs",
    "batter_a_form5_sr",
    "batter_a_form5_innings",
    "batter_a_form5_balls",
    "batter_a_form10_runs",
    "batter_a_form10_sr",
    "batter_a_form10_innings",
    "batter_a_form10_balls",
    "batter_b_form5_runs",
    "batter_b_form5_sr",
    "batter_b_form5_innings",
    "batter_b_form5_balls",
    "batter_b_form10_runs",
    "batter_b_form10_sr",
    "batter_b_form10_innings",
    "batter_b_form10_balls",
    # Symmetric pair aggregates
    "pair_mean_prior_avg",
    "pair_mean_prior_sr",
    "pair_mean_phase_sr",
    "pair_mean_form5_sr",
    "pair_mean_form10_sr",
    # Batting team & opposition bowling in remaining overs
    "team_rem_runs_avg",
    "team_rem_wickets_avg",
    "team_rem_sample_count",
    "opp_rem_runs_conceded_avg",
    "opp_rem_wickets_avg",
    "opp_rem_economy",
    "opp_rem_sample_count",
    # Venue lookups
    "venue_first_innings_avg",
    "venue_rem_runs_avg",
    "venue_match_count",
    # 9. Settled batter performance (14 features)
    "batter_a_is_settled",
    "batter_a_cond_sr",
    "batter_a_accel_delta",
    "batter_a_dismissal_prob",
    "batter_a_finishing_sr",
    "batter_b_is_settled",
    "batter_b_cond_sr",
    "batter_b_accel_delta",
    "batter_b_dismissal_prob",
    "batter_b_finishing_sr",
    "pair_settled_count",
    "pair_mean_accel_delta",
    "pair_mean_dismissal_prob",
    "pair_mean_finishing_sr",
    # 10. Partnership performance & batting recovery (7 features)
    "partnership_sr",
    "partnership_avg_contrib",
    "partnership_sample_balls",
    "partnership_has_sufficient",
    "team_post_wicket_rr",
    "team_cond_rem_rr",
    "team_recovery_ratio",
    # 11. Enhanced venue intelligence (4 features)
    "venue_cond_rem_runs",
    "venue_rem_runs_std",
    "venue_recent_trend_total",
    "venue_cond_rem_rr",
    # 12. Feature interactions (6 features)
    "inter_bat_vs_bowl",
    "inter_depth_x_wickets_rem",
    "inter_finishing_x_balls_rem",
    "inter_venue_x_opp_bowling",
    "inter_crr_x_hist_accel",
    "inter_bat_pos_vs_opp_wickets",
)

OUTPUT_DATASET_COLUMNS: tuple[str, ...] = (
    ("match_id", "match_date", "season", "batting_team", "bowling_team", "venue")
    + FEATURE_COLUMNS
    + ("remaining_runs",)
)


def phase_for_next_over(overs_completed: int) -> str:
    """Return the phase ('powerplay', 'middle', 'death') of the next over to be bowled."""
    if overs_completed < 6:
        return "powerplay"
    if overs_completed < 15:
        return "middle"
    return "death"


def _safe_sr(runs: int, balls: int, fallback: float) -> float:
    return (100.0 * runs / balls) if balls > 0 else fallback


def _compute_batter_features(
    history: list[BatterInningsRecord],
    next_phase: str,
    live_runs: int = 0,
    live_balls: int = 0,
) -> dict[str, float | int]:
    """Compute career, phase, form, and settled-state performance for one batter."""
    is_settled = 1 if (live_balls >= SETTLED_BALL_THRESHOLD or live_runs >= SETTLED_RUN_THRESHOLD) else 0
    if not history:
        phase_default = DEFAULT_PHASE_SR[next_phase]
        return {
            "prior_avg": DEFAULT_BATTER_AVG,
            "prior_sr": DEFAULT_BATTER_SR,
            "phase_sr": phase_default,
            "prior_innings": 0,
            "prior_balls": 0,
            "form5_runs": 0,
            "form5_sr": DEFAULT_BATTER_SR,
            "form5_innings": 0,
            "form5_balls": 0,
            "form10_runs": 0,
            "form10_sr": DEFAULT_BATTER_SR,
            "form10_innings": 0,
            "form10_balls": 0,
            "is_settled": is_settled,
            "cond_sr": phase_default,
            "accel_delta": 0.0,
            "dismissal_prob": DEFAULT_DISMISSAL_PROB,
            "finishing_sr": DEFAULT_PHASE_SR["death"],
        }

    total_runs = sum(r.runs for r in history)
    total_balls = sum(r.balls for r in history)
    total_dismissals = sum(r.dismissed for r in history)
    n_inn = len(history)
    prior_avg = (
        float(total_runs) / total_dismissals
        if total_dismissals > 0
        else (float(total_runs) if total_runs > 0 else DEFAULT_BATTER_AVG)
    )
    prior_sr = _safe_sr(total_runs, total_balls, DEFAULT_BATTER_SR)

    if next_phase == "powerplay":
        ph_runs = sum(r.pp_runs for r in history)
        ph_balls = sum(r.pp_balls for r in history)
    elif next_phase == "middle":
        ph_runs = sum(r.mid_runs for r in history)
        ph_balls = sum(r.mid_balls for r in history)
    else:
        ph_runs = sum(r.death_runs for r in history)
        ph_balls = sum(r.death_balls for r in history)

    phase_sr = _safe_sr(ph_runs, ph_balls, prior_sr) if ph_balls >= MIN_PHASE_BALLS else prior_sr

    # Settled vs newly arrived acceleration & finishing ability
    early_runs = sum(r.early_runs for r in history)
    early_balls = sum(r.early_balls for r in history)
    settled_runs = sum(r.settled_runs for r in history)
    settled_balls = sum(r.settled_balls for r in history)
    death_settled_runs = sum(r.death_settled_runs for r in history)
    death_settled_balls = sum(r.death_settled_balls for r in history)
    death_runs_all = sum(r.death_runs for r in history)
    death_balls_all = sum(r.death_balls for r in history)

    early_sr = _safe_sr(early_runs, early_balls, prior_sr) if early_balls >= MIN_PHASE_BALLS else prior_sr
    settled_sr = (
        _safe_sr(settled_runs, settled_balls, prior_sr)
        if settled_balls >= MIN_PHASE_BALLS
        else prior_sr
    )
    accel_delta = settled_sr - early_sr

    death_sr = (
        _safe_sr(death_runs_all, death_balls_all, DEFAULT_PHASE_SR["death"])
        if death_balls_all >= MIN_PHASE_BALLS
        else max(prior_sr, DEFAULT_PHASE_SR["death"] * 0.9)
    )
    finishing_sr = (
        _safe_sr(death_settled_runs, death_settled_balls, death_sr)
        if death_settled_balls >= MIN_PHASE_BALLS
        else death_sr
    )

    if is_settled:
        cond_sr = finishing_sr if next_phase == "death" else settled_sr
    else:
        cond_sr = 0.6 * early_sr + 0.4 * phase_sr

    # Comparable-state historical dismissal probability
    early_dism = sum(r.early_dismissed for r in history)
    settled_dism = sum(r.settled_dismissed for r in history)
    settled_reached = sum(1 for r in history if r.balls > SETTLED_BALL_THRESHOLD)
    overall_dism_prob = total_dismissals / n_inn if n_inn > 0 else DEFAULT_DISMISSAL_PROB
    if is_settled:
        dismissal_prob = (
            settled_dism / settled_reached if settled_reached >= 3 else overall_dism_prob
        )
    else:
        dismissal_prob = early_dism / n_inn if n_inn >= 3 else overall_dism_prob

    last5 = history[-5:]
    f5_runs = sum(r.runs for r in last5)
    f5_balls = sum(r.balls for r in last5)

    last10 = history[-10:]
    f10_runs = sum(r.runs for r in last10)
    f10_balls = sum(r.balls for r in last10)

    return {
        "prior_avg": round(prior_avg, 4),
        "prior_sr": round(prior_sr, 4),
        "phase_sr": round(phase_sr, 4),
        "prior_innings": n_inn,
        "prior_balls": total_balls,
        "form5_runs": f5_runs,
        "form5_sr": round(_safe_sr(f5_runs, f5_balls, prior_sr), 4),
        "form5_innings": len(last5),
        "form5_balls": f5_balls,
        "form10_runs": f10_runs,
        "form10_sr": round(_safe_sr(f10_runs, f10_balls, prior_sr), 4),
        "form10_innings": len(last10),
        "form10_balls": f10_balls,
        "is_settled": is_settled,
        "cond_sr": round(cond_sr, 4),
        "accel_delta": round(accel_delta, 4),
        "dismissal_prob": round(min(1.0, max(0.0, dismissal_prob)), 4),
        "finishing_sr": round(finishing_sr, 4),
    }


def _select_prioritised_records(
    records: list[InningsOverSummary],
    season: str,
    overs_completed: int,
    min_sample: int,
) -> list[InningsOverSummary]:
    """Filter active records at overs_completed, prioritising current, previous, then all seasons."""
    over_idx = overs_completed - 1
    active = [r for r in records if r.active_after_over[over_idx]]
    if not active:
        return []

    current_season = [r for r in active if r.season == season]
    if len(current_season) >= min_sample:
        return current_season

    prev_season_str = str(int(season) - 1) if season.isdigit() else ""
    recent_seasons = [r for r in active if r.season in (season, prev_season_str)]
    if len(recent_seasons) >= min_sample:
        return recent_seasons

    return active


def _remaining_stats(
    records: list[InningsOverSummary],
    overs_completed: int,
) -> tuple[float, float, float, int]:
    """Compute (mean_rem_runs, mean_rem_wickets, economy, sample_count) for overs > overs_completed."""
    if not records:
        return 0.0, 0.0, DEFAULT_LEAGUE_ECONOMY, 0

    rem_runs_list: list[int] = []
    rem_wickets_list: list[int] = []
    total_bowler_runs = 0
    total_legal_balls = 0

    for rec in records:
        rem_runs_list.append(sum(rec.over_runs[overs_completed:]))
        rem_wickets_list.append(sum(rec.over_wickets[overs_completed:]))
        total_bowler_runs += sum(rec.over_bowler_runs[overs_completed:])
        total_legal_balls += sum(rec.over_legal_balls[overs_completed:])

    n = len(records)
    mean_runs = sum(rem_runs_list) / n
    mean_wickets = sum(rem_wickets_list) / n
    economy = (
        6.0 * total_bowler_runs / total_legal_balls
        if total_legal_balls > 0
        else DEFAULT_LEAGUE_ECONOMY
    )
    return mean_runs, mean_wickets, economy, n


def _comparable_wicket_rem_runs(
    records: list[InningsOverSummary],
    overs_completed: int,
    wickets_lost: int,
    fallback_mean: float,
) -> tuple[float, float]:
    """Return (mean, std) of remaining runs under comparable wickets lost at overs_completed."""
    if not records:
        return fallback_mean, DEFAULT_VENUE_REM_STD

    over_idx = overs_completed - 1
    all_rem = [float(sum(r.over_runs[overs_completed:])) for r in records]
    comparable = [
        float(sum(r.over_runs[overs_completed:]))
        for r in records
        if abs(r.cum_wickets_after_over[over_idx] - wickets_lost) <= 1
    ]
    chosen = comparable if len(comparable) >= 3 else all_rem
    mean_val = sum(chosen) / len(chosen)
    if len(all_rem) > 1:
        overall_mean = sum(all_rem) / len(all_rem)
        variance = sum((x - overall_mean) ** 2 for x in all_rem) / (len(all_rem) - 1)
        std_val = math.sqrt(variance)
    else:
        std_val = DEFAULT_VENUE_REM_STD
    return mean_val, std_val


def _post_wicket_rr(records: list[InningsOverSummary], fallback_rr: float) -> float:
    """Compute average scoring rate per over immediately after a wicket falls."""
    pw_runs = sum(r.post_wicket_runs for r in records)
    pw_overs = sum(r.post_wicket_overs for r in records)
    return (pw_runs / pw_overs) if pw_overs >= 5 else fallback_rr


def build_snapshot_features(
    snapshot: Mapping[str, Any],
    store: HistoricalStore,
    *,
    cutoff_date: str | None = None,
) -> dict[str, float | int]:
    """Compute the full feature dictionary for one over-end snapshot or live API request."""
    overs_completed = int(snapshot["overs_completed"])
    current_score = int(snapshot["current_score"])
    wickets_lost = int(snapshot["wickets_lost"])
    last_5_runs = int(snapshot.get("last_5_runs") or 0)
    last_5_wickets = int(snapshot.get("last_5_wickets") or 0)

    if overs_completed < 1 or overs_completed > 19:
        raise ValueError(f"overs_completed must be in 1..19, got {overs_completed}")

    effective_cutoff = cutoff_date or str(snapshot.get("match_date") or "9999-12-31")
    season = str(snapshot.get("season") or "")
    next_phase = phase_for_next_over(overs_completed)

    # Canonicalise batter pair for order invariance
    b_a_name = normalise_player(str(snapshot.get("batter_a") or UNKNOWN_BATTER))
    b_a_runs = int(snapshot["runs_a"])
    b_a_balls = int(snapshot["balls_a"])

    b_b_name = normalise_player(str(snapshot.get("batter_b") or UNKNOWN_BATTER))
    b_b_runs = int(snapshot["runs_b"])
    b_b_balls = int(snapshot["balls_b"])

    pair = sorted(
        [(b_a_name, b_a_runs, b_a_balls), (b_b_name, b_b_runs, b_b_balls)],
        key=lambda item: (1 if item[0] == UNKNOWN_BATTER else 0, item[0], item[1], item[2]),
    )
    (name_a, runs_a, balls_a), (name_b, runs_b, balls_b) = pair

    hist_a = store.batter_history_before(name_a, effective_cutoff)
    hist_b = store.batter_history_before(name_b, effective_cutoff)
    stats_a = _compute_batter_features(hist_a, next_phase, live_runs=runs_a, live_balls=balls_a)
    stats_b = _compute_batter_features(hist_b, next_phase, live_runs=runs_b, live_balls=balls_b)

    # League fallback for remaining overs
    overs_remaining = 20 - overs_completed
    league_all = store.league_innings_before(effective_cutoff)
    league_active = [r for r in league_all if r.active_after_over[overs_completed - 1]]
    if league_active:
        lg_rem_runs, lg_rem_wickets, lg_rem_econ, _ = _remaining_stats(
            league_active, overs_completed
        )
        lg_total_avg = sum(r.final_score for r in league_all) / len(league_all)
        lg_post_wkt_rr = _post_wicket_rr(league_active, lg_rem_runs / overs_remaining)
    else:
        lg_rem_runs = DEFAULT_LEAGUE_RUN_RATE_PER_OVER * overs_remaining
        lg_rem_wickets = DEFAULT_LEAGUE_WICKETS_PER_OVER * overs_remaining
        lg_rem_econ = DEFAULT_LEAGUE_ECONOMY
        lg_total_avg = DEFAULT_LEAGUE_FIRST_INNINGS_TOTAL
        lg_post_wkt_rr = DEFAULT_LEAGUE_RUN_RATE_PER_OVER

    # Batting team remaining-over & recovery features
    bat_team_all = store.batting_team_history_before(str(snapshot["batting_team"]), effective_cutoff)
    bat_hist = _select_prioritised_records(
        bat_team_all,
        season,
        overs_completed,
        MIN_TEAM_SAMPLE,
    )
    if bat_hist:
        team_rem_runs, team_rem_wickets, _, team_samples = _remaining_stats(
            bat_hist, overs_completed
        )
        team_cond_rem_runs, _ = _comparable_wicket_rem_runs(
            bat_hist, overs_completed, wickets_lost, team_rem_runs
        )
        team_pw_rr = _post_wicket_rr(bat_hist, lg_post_wkt_rr)
    else:
        team_rem_runs, team_rem_wickets, team_samples = lg_rem_runs, lg_rem_wickets, 0
        team_cond_rem_runs = lg_rem_runs
        team_pw_rr = lg_post_wkt_rr

    team_rem_rr = team_rem_runs / overs_remaining
    team_cond_rem_rr = team_cond_rem_runs / overs_remaining
    team_recovery_ratio = team_pw_rr / max(team_rem_rr, 1.0)

    # Opposition bowling remaining-over features
    bowl_hist = _select_prioritised_records(
        store.bowling_team_history_before(str(snapshot["bowling_team"]), effective_cutoff),
        season,
        overs_completed,
        MIN_TEAM_SAMPLE,
    )
    if bowl_hist:
        opp_rem_runs, opp_rem_wickets, opp_rem_econ, opp_samples = _remaining_stats(
            bowl_hist, overs_completed
        )
    else:
        opp_rem_runs, opp_rem_wickets, opp_rem_econ, opp_samples = (
            lg_rem_runs,
            lg_rem_wickets,
            lg_rem_econ,
            0,
        )

    # Group 10: Partnership performance with team-level fallback
    pair_hist = store.partnership_history_before(name_a, name_b, effective_cutoff)
    pair_balls_hist = sum(r.balls for r in pair_hist)
    pair_runs_hist = sum(r.runs for r in pair_hist)
    pair_stands = len(pair_hist)
    has_sufficient_partnership = (
        1 if (pair_balls_hist >= MIN_PARTNERSHIP_BALLS and pair_stands >= MIN_PARTNERSHIP_STANDS) else 0
    )
    team_fallback_sr = max(team_rem_rr / 6.0 * 100.0, 0.5 * (float(stats_a["prior_sr"]) + float(stats_b["prior_sr"])))
    if has_sufficient_partnership:
        partnership_sr = _safe_sr(pair_runs_hist, pair_balls_hist, team_fallback_sr)
        partnership_avg_contrib = pair_runs_hist / pair_stands
    else:
        partnership_sr = team_fallback_sr
        partnership_avg_contrib = (
            max(10.0, team_rem_runs / max(10 - wickets_lost, 1) * 1.5)
            if team_samples > 0
            else DEFAULT_PARTNERSHIP_CONTRIB
        )

    # Group 11: Enhanced venue intelligence
    venue_all = store.venue_history_before(str(snapshot["venue"]), effective_cutoff)
    venue_match_count = len(venue_all)
    venue_first_innings_avg = (
        sum(r.final_score for r in venue_all) / venue_match_count
        if venue_match_count > 0
        else lg_total_avg
    )
    venue_recent = venue_all[-5:]
    venue_recent_avg = (
        sum(r.final_score for r in venue_recent) / len(venue_recent)
        if venue_recent
        else venue_first_innings_avg
    )
    venue_recent_trend_total = venue_recent_avg - venue_first_innings_avg

    venue_active = _select_prioritised_records(
        venue_all, season, overs_completed, MIN_VENUE_SAMPLE
    )
    if venue_active:
        venue_rem_runs_avg, _, _, _ = _remaining_stats(venue_active, overs_completed)
        venue_cond_rem_runs, venue_rem_runs_std = _comparable_wicket_rem_runs(
            venue_active, overs_completed, wickets_lost, venue_rem_runs_avg
        )
    else:
        venue_rem_runs_avg = lg_rem_runs
        venue_cond_rem_runs, venue_rem_runs_std = _comparable_wicket_rem_runs(
            league_active, overs_completed, wickets_lost, lg_rem_runs
        )

    venue_cond_rem_rr = venue_cond_rem_runs / overs_remaining

    # Symmetric pair metrics for Groups 9 & 12
    pair_settled_count = int(stats_a["is_settled"]) + int(stats_b["is_settled"])
    pair_mean_prior_avg = 0.5 * (float(stats_a["prior_avg"]) + float(stats_b["prior_avg"]))
    pair_mean_prior_sr = 0.5 * (float(stats_a["prior_sr"]) + float(stats_b["prior_sr"]))
    pair_mean_phase_sr = 0.5 * (float(stats_a["phase_sr"]) + float(stats_b["phase_sr"]))
    pair_mean_form5_sr = 0.5 * (float(stats_a["form5_sr"]) + float(stats_b["form5_sr"]))
    pair_mean_form10_sr = 0.5 * (float(stats_a["form10_sr"]) + float(stats_b["form10_sr"]))
    pair_mean_accel_delta = 0.5 * (float(stats_a["accel_delta"]) + float(stats_b["accel_delta"]))
    pair_mean_dismissal_prob = 0.5 * (
        float(stats_a["dismissal_prob"]) + float(stats_b["dismissal_prob"])
    )
    pair_mean_finishing_sr = 0.5 * (
        float(stats_a["finishing_sr"]) + float(stats_b["finishing_sr"])
    )

    current_run_rate = current_score / overs_completed
    wickets_in_hand = 10 - wickets_lost
    balls_left = 6 * overs_remaining
    opp_rem_wkts_per_over = opp_rem_wickets / overs_remaining

    # Group 12: Domain feature interactions
    inter_bat_vs_bowl = (pair_mean_prior_sr / 100.0) * (
        DEFAULT_LEAGUE_ECONOMY / max(opp_rem_econ, 4.0)
    )
    inter_depth_x_wickets_rem = wickets_in_hand * team_rem_rr
    inter_finishing_x_balls_rem = (pair_mean_finishing_sr / 100.0) * overs_remaining
    inter_venue_x_opp_bowling = venue_cond_rem_runs * (opp_rem_econ / DEFAULT_LEAGUE_ECONOMY)
    inter_crr_x_hist_accel = current_run_rate * max(0.5, 1.0 + pair_mean_accel_delta / 100.0)
    inter_bat_pos_vs_opp_wickets = (
        pair_mean_prior_avg * (1.0 - pair_mean_dismissal_prob)
    ) / max(opp_rem_wkts_per_over, 0.05)

    recent_overs = min(overs_completed, 5)
    return {
        "overs_completed": overs_completed,
        "current_score": current_score,
        "wickets_lost": wickets_lost,
        "wickets_in_hand": wickets_in_hand,
        "balls_left": balls_left,
        "current_run_rate": round(current_run_rate, 4),
        "run_rate_projection": round(current_score * 20.0 / overs_completed, 4),
        "last_5_runs": last_5_runs,
        "last_5_wickets": last_5_wickets,
        "recent_run_rate": round(last_5_runs / recent_overs, 4),
        "runs_a": runs_a,
        "balls_a": balls_a,
        "live_sr_a": round(_safe_sr(runs_a, balls_a, float(stats_a["prior_sr"])), 4),
        "runs_b": runs_b,
        "balls_b": balls_b,
        "live_sr_b": round(_safe_sr(runs_b, balls_b, float(stats_b["prior_sr"])), 4),
        "pair_runs": runs_a + runs_b,
        "pair_balls": balls_a + balls_b,
        "batter_a_prior_avg": stats_a["prior_avg"],
        "batter_a_prior_sr": stats_a["prior_sr"],
        "batter_a_phase_sr": stats_a["phase_sr"],
        "batter_a_prior_innings": stats_a["prior_innings"],
        "batter_a_prior_balls": stats_a["prior_balls"],
        "batter_b_prior_avg": stats_b["prior_avg"],
        "batter_b_prior_sr": stats_b["prior_sr"],
        "batter_b_phase_sr": stats_b["phase_sr"],
        "batter_b_prior_innings": stats_b["prior_innings"],
        "batter_b_prior_balls": stats_b["prior_balls"],
        "batter_a_form5_runs": stats_a["form5_runs"],
        "batter_a_form5_sr": stats_a["form5_sr"],
        "batter_a_form5_innings": stats_a["form5_innings"],
        "batter_a_form5_balls": stats_a["form5_balls"],
        "batter_a_form10_runs": stats_a["form10_runs"],
        "batter_a_form10_sr": stats_a["form10_sr"],
        "batter_a_form10_innings": stats_a["form10_innings"],
        "batter_a_form10_balls": stats_a["form10_balls"],
        "batter_b_form5_runs": stats_b["form5_runs"],
        "batter_b_form5_sr": stats_b["form5_sr"],
        "batter_b_form5_innings": stats_b["form5_innings"],
        "batter_b_form5_balls": stats_b["form5_balls"],
        "batter_b_form10_runs": stats_b["form10_runs"],
        "batter_b_form10_sr": stats_b["form10_sr"],
        "batter_b_form10_innings": stats_b["form10_innings"],
        "batter_b_form10_balls": stats_b["form10_balls"],
        "pair_mean_prior_avg": round(pair_mean_prior_avg, 4),
        "pair_mean_prior_sr": round(pair_mean_prior_sr, 4),
        "pair_mean_phase_sr": round(pair_mean_phase_sr, 4),
        "pair_mean_form5_sr": round(pair_mean_form5_sr, 4),
        "pair_mean_form10_sr": round(pair_mean_form10_sr, 4),
        "team_rem_runs_avg": round(team_rem_runs, 4),
        "team_rem_wickets_avg": round(team_rem_wickets, 4),
        "team_rem_sample_count": team_samples,
        "opp_rem_runs_conceded_avg": round(opp_rem_runs, 4),
        "opp_rem_wickets_avg": round(opp_rem_wickets, 4),
        "opp_rem_economy": round(opp_rem_econ, 4),
        "opp_rem_sample_count": opp_samples,
        "venue_first_innings_avg": round(venue_first_innings_avg, 4),
        "venue_rem_runs_avg": round(venue_rem_runs_avg, 4),
        "venue_match_count": venue_match_count,
        "batter_a_is_settled": stats_a["is_settled"],
        "batter_a_cond_sr": stats_a["cond_sr"],
        "batter_a_accel_delta": stats_a["accel_delta"],
        "batter_a_dismissal_prob": stats_a["dismissal_prob"],
        "batter_a_finishing_sr": stats_a["finishing_sr"],
        "batter_b_is_settled": stats_b["is_settled"],
        "batter_b_cond_sr": stats_b["cond_sr"],
        "batter_b_accel_delta": stats_b["accel_delta"],
        "batter_b_dismissal_prob": stats_b["dismissal_prob"],
        "batter_b_finishing_sr": stats_b["finishing_sr"],
        "pair_settled_count": pair_settled_count,
        "pair_mean_accel_delta": round(pair_mean_accel_delta, 4),
        "pair_mean_dismissal_prob": round(pair_mean_dismissal_prob, 4),
        "pair_mean_finishing_sr": round(pair_mean_finishing_sr, 4),
        "partnership_sr": round(partnership_sr, 4),
        "partnership_avg_contrib": round(partnership_avg_contrib, 4),
        "partnership_sample_balls": pair_balls_hist,
        "partnership_has_sufficient": has_sufficient_partnership,
        "team_post_wicket_rr": round(team_pw_rr, 4),
        "team_cond_rem_rr": round(team_cond_rem_rr, 4),
        "team_recovery_ratio": round(team_recovery_ratio, 4),
        "venue_cond_rem_runs": round(venue_cond_rem_runs, 4),
        "venue_rem_runs_std": round(venue_rem_runs_std, 4),
        "venue_recent_trend_total": round(venue_recent_trend_total, 4),
        "venue_cond_rem_rr": round(venue_cond_rem_rr, 4),
        "inter_bat_vs_bowl": round(inter_bat_vs_bowl, 4),
        "inter_depth_x_wickets_rem": round(inter_depth_x_wickets_rem, 4),
        "inter_finishing_x_balls_rem": round(inter_finishing_x_balls_rem, 4),
        "inter_venue_x_opp_bowling": round(inter_venue_x_opp_bowling, 4),
        "inter_crr_x_hist_accel": round(inter_crr_x_hist_accel, 4),
        "inter_bat_pos_vs_opp_wickets": round(inter_bat_pos_vs_opp_wickets, 4),
    }
