"""Tests for enhanced cricket-domain features (Groups 9-12)."""

from __future__ import annotations

import math

from src.data.normalise import UNKNOWN_BATTER
from src.features.feature_builder import build_snapshot_features
from src.features.historical_store import HistoricalStore


def _deliveries_for_enhanced_tests() -> list[dict]:
    rows: list[dict] = []
    # Two prior matches before 2024-04-10 to populate batter settled, partnership, recovery & venue stats
    for idx, (mid, mdate) in enumerate([("m_old_1", "2024-04-01"), ("m_old_2", "2024-04-05")]):
        for ov in range(20):
            for ball in range(1, 7):
                is_wicket = 1 if (ov == 4 and ball == 6) or (ov == 12 and ball == 6) else 0
                # Batter A faces balls 1..15 (accelerates after 10 balls), Batter B supports
                batter = "A Batter" if ball <= 4 else "B Batter"
                non_striker = "B Batter" if ball <= 4 else "A Batter"
                runs_bat = 1 if ov < 4 else (3 if ov >= 15 else 2)
                if ov == 19 and ball == 6 and idx == 1:
                    runs_bat += 2
                rows.append({
                    "match_id": mid,
                    "match_date": mdate,
                    "season": "2024",
                    "venue": "Test Venue",
                    "allocated_overs": 20,
                    "innings_number": 1,
                    "is_super_over": 0,
                    "batting_team": "Team Alpha",
                    "bowling_team": "Team Beta",
                    "over_number": ov,
                    "ball_in_over": ball,
                    "legal_ball_in_over": ball,
                    "batter": batter,
                    "non_striker": non_striker,
                    "bowler": "Bowler One",
                    "runs_batter": runs_bat,
                    "runs_extras": 0,
                    "runs_total": runs_bat,
                    "wides": 0,
                    "noballs": 0,
                    "byes": 0,
                    "legbyes": 0,
                    "penalty_runs": 0,
                    "innings_penalty_runs": 0,
                    "is_legal_ball": 1,
                    "is_wicket": is_wicket,
                    "wicket_kind": "caught" if is_wicket else "",
                    "player_out": "C Batter" if is_wicket else "",
                })
    return rows


def test_settled_batter_partnership_venue_and_interactions() -> None:
    store = HistoricalStore.from_deliveries(_deliveries_for_enhanced_tests())

    settled_snap = {
        "batting_team": "Team Alpha",
        "bowling_team": "Team Beta",
        "venue": "Test Venue",
        "overs_completed": 15,
        "current_score": 165,
        "wickets_lost": 2,
        "batter_a": "A Batter",
        "runs_a": 48,
        "balls_a": 28,
        "batter_b": "B Batter",
        "runs_b": 12,
        "balls_b": 6,
    }
    feats = build_snapshot_features(settled_snap, store, cutoff_date="2024-04-10")

    # Group 9: A Batter is settled (balls=28 >= 10), B Batter is newly arrived (balls=6, runs=12)
    assert feats["pair_settled_count"] == 1
    assert feats["batter_a_is_settled"] == 1
    assert feats["batter_b_is_settled"] == 0
    assert feats["batter_a_accel_delta"] > 0.0
    assert 0.0 <= feats["batter_a_dismissal_prob"] <= 1.0
    assert feats["batter_a_finishing_sr"] > 0.0

    # Group 10: Sufficient partnership history between A Batter and B Batter
    assert feats["partnership_has_sufficient"] == 1
    assert feats["partnership_sample_balls"] >= 18
    assert feats["partnership_sr"] > 100.0
    assert feats["team_post_wicket_rr"] > 0.0
    assert feats["team_recovery_ratio"] > 0.0

    # Group 11: Enhanced venue intelligence
    assert feats["venue_cond_rem_runs"] > 0.0
    assert feats["venue_rem_runs_std"] >= 0.0
    assert feats["venue_cond_rem_rr"] > 0.0

    # Group 12: Interactions are finite and positive
    for k, v in feats.items():
        if str(k).startswith("inter_"):
            assert math.isfinite(float(v))

    # Symmetry check when swapping batter A and batter B
    swapped = dict(settled_snap)
    swapped["batter_a"], swapped["batter_b"] = settled_snap["batter_b"], settled_snap["batter_a"]
    swapped["runs_a"], swapped["runs_b"] = settled_snap["runs_b"], settled_snap["runs_a"]
    swapped["balls_a"], swapped["balls_b"] = settled_snap["balls_b"], settled_snap["balls_a"]
    feats_swapped = build_snapshot_features(swapped, store, cutoff_date="2024-04-10")
    assert feats_swapped == feats


def test_partnership_falls_back_cleanly_for_unknown_or_sparse_pair() -> None:
    store = HistoricalStore.from_deliveries(_deliveries_for_enhanced_tests())
    snap = {
        "batting_team": "Team Alpha",
        "bowling_team": "Team Beta",
        "venue": "Test Venue",
        "overs_completed": 10,
        "current_score": 85,
        "wickets_lost": 3,
        "batter_a": "A Batter",
        "runs_a": 20,
        "balls_a": 14,
        "batter_b": UNKNOWN_BATTER,
        "runs_b": 0,
        "balls_b": 0,
    }
    feats = build_snapshot_features(snap, store, cutoff_date="2024-04-10")
    assert feats["partnership_has_sufficient"] == 0
    assert feats["partnership_sample_balls"] == 0
    assert feats["partnership_sr"] > 0.0
    assert feats["partnership_avg_contrib"] > 0.0
