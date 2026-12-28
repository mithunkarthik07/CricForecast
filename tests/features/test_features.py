"""Leakage, edge-case, and consistency tests for Phase 3 features (Task 3.5)."""

from copy import deepcopy

from src.data.delivery_parser import parse_match_deliveries
from src.data.normalise import UNKNOWN_BATTER
from src.data.snapshots import build_over_snapshots
from src.features.feature_builder import FEATURE_COLUMNS, build_snapshot_features
from src.features.historical_store import HistoricalStore
from src.models.splits import split_development_and_test, validate_no_match_overlap


def _synthetic_match(
    match_id: str,
    match_date: str,
    season: str,
    *,
    venue: str = "Wankhede Stadium, Mumbai",
    batting_team: str = "Mumbai Indians",
    bowling_team: str = "Chennai Super Kings",
    batter_a: str = "R Sharma",
    batter_b: str = "SA Yadav",
    runs_per_ball_first_10: int = 1,
    runs_per_ball_last_10: int = 2,
) -> dict:
    overs = []
    for ov in range(20):
        rpb = runs_per_ball_first_10 if ov < 10 else runs_per_ball_last_10
        deliveries = [
            {
                "batter": batter_a if i % 2 == 0 else batter_b,
                "non_striker": batter_b if i % 2 == 0 else batter_a,
                "bowler": "RA Jadeja",
                "runs": {"batter": rpb, "extras": 0, "total": rpb},
            }
            for i in range(6)
        ]
        overs.append({"over": ov, "deliveries": deliveries})

    return {
        "info": {
            "dates": [match_date],
            "season": season,
            "venue": venue,
            "overs": 20,
            "teams": [batting_team, bowling_team],
        },
        "innings": [{"team": batting_team, "overs": overs}],
    }


def test_changing_future_deliveries_leaves_earlier_features_unchanged() -> None:
    m_hist = _synthetic_match("100", "2023-04-01", "2023")
    m_target_a = _synthetic_match("200", "2024-04-10", "2024", runs_per_ball_last_10=1)
    m_target_b = deepcopy(m_target_a)
    # Alter future deliveries (overs 11..20)
    for ov in m_target_b["innings"][0]["overs"][10:]:
        for d in ov["deliveries"]:
            d["runs"] = {"batter": 6, "extras": 0, "total": 6}

    deliv_a = parse_match_deliveries("100", m_hist) + parse_match_deliveries("200", m_target_a)
    deliv_b = parse_match_deliveries("100", m_hist) + parse_match_deliveries("200", m_target_b)

    snaps_a, _, _ = build_over_snapshots(parse_match_deliveries("200", m_target_a))
    snaps_b, _, _ = build_over_snapshots(parse_match_deliveries("200", m_target_b))

    snap10_a = next(s for s in snaps_a if s["overs_completed"] == 10)
    snap10_b = next(s for s in snaps_b if s["overs_completed"] == 10)
    assert snap10_a["remaining_runs"] != snap10_b["remaining_runs"]

    feats_a = build_snapshot_features(
        snap10_a, HistoricalStore.from_deliveries(deliv_a), cutoff_date="2024-04-10"
    )
    feats_b = build_snapshot_features(
        snap10_b, HistoricalStore.from_deliveries(deliv_b), cutoff_date="2024-04-10"
    )
    assert feats_a == feats_b


def test_adding_future_match_leaves_previous_features_unchanged() -> None:
    d_base = parse_match_deliveries("100", _synthetic_match("100", "2023-04-01", "2023"))
    d_target = parse_match_deliveries("200", _synthetic_match("200", "2024-04-10", "2024"))
    d_future = parse_match_deliveries(
        "300", _synthetic_match("300", "2025-05-01", "2025", runs_per_ball_first_10=4)
    )

    store_before = HistoricalStore.from_deliveries(d_base + d_target)
    store_after = HistoricalStore.from_deliveries(d_base + d_target + d_future)

    snaps, _, _ = build_over_snapshots(d_target)
    snap15 = next(s for s in snaps if s["overs_completed"] == 15)

    feats_before = build_snapshot_features(snap15, store_before, cutoff_date="2024-04-10")
    feats_after = build_snapshot_features(snap15, store_after, cutoff_date="2024-04-10")
    assert feats_before == feats_after


def test_unknown_batter_new_venue_and_zero_balls_produce_valid_features() -> None:
    store = HistoricalStore.from_deliveries(
        parse_match_deliveries("100", _synthetic_match("100", "2023-04-01", "2023"))
    )
    edge_snapshot = {
        "match_id": "205",
        "match_date": "2024-04-12",
        "season": "2024",
        "batting_team": "Mumbai Indians",
        "bowling_team": "Chennai Super Kings",
        "venue": "Brand New Unseen Stadium",
        "overs_completed": 5,
        "current_score": 42,
        "wickets_lost": 1,
        "batter_a": UNKNOWN_BATTER,
        "runs_a": 0,
        "balls_a": 0,
        "batter_b": "New Debutant",
        "runs_b": 0,
        "balls_b": 0,
        "last_5_runs": 42,
        "last_5_wickets": 1,
    }
    feats = build_snapshot_features(edge_snapshot, store, cutoff_date="2024-04-12")
    assert tuple(feats.keys()) == FEATURE_COLUMNS
    assert feats["venue_match_count"] == 0
    assert feats["batter_a_prior_innings"] == 0
    assert feats["batter_b_prior_innings"] == 0
    assert all(v is not None for v in feats.values())


def test_batter_pair_order_invariance_and_offline_api_parity() -> None:
    d_hist = parse_match_deliveries("100", _synthetic_match("100", "2023-04-01", "2023"))
    store = HistoricalStore.from_deliveries(d_hist)

    snap_ab = {
        "match_id": "210",
        "match_date": "2024-04-15",
        "season": "2024",
        "batting_team": "Mumbai Indians",
        "bowling_team": "Chennai Super Kings",
        "venue": "Wankhede Stadium, Mumbai",
        "overs_completed": 12,
        "current_score": 110,
        "wickets_lost": 2,
        "batter_a": "R Sharma",
        "runs_a": 54,
        "balls_a": 32,
        "batter_b": "SA Yadav",
        "runs_b": 38,
        "balls_b": 21,
        "last_5_runs": 48,
        "last_5_wickets": 1,
    }
    snap_ba = {
        **snap_ab,
        "batter_a": "SA Yadav",
        "runs_a": 38,
        "balls_a": 21,
        "batter_b": "R Sharma",
        "runs_b": 54,
        "balls_b": 32,
    }

    feats_ab = build_snapshot_features(snap_ab, store, cutoff_date="2024-04-15")
    feats_ba = build_snapshot_features(snap_ba, store, cutoff_date="2024-04-15")
    assert feats_ab == feats_ba

    # Simulated API call without explicit cutoff_date uses match_date identically
    feats_api = build_snapshot_features(snap_ab, store)
    assert feats_ab == feats_api


def test_no_duplicate_keys_or_split_overlap() -> None:
    d23 = parse_match_deliveries("101", _synthetic_match("101", "2023-04-01", "2023"))
    d24 = parse_match_deliveries("102", _synthetic_match("102", "2024-04-01", "2024"))
    d25 = parse_match_deliveries("103", _synthetic_match("103", "2025-04-01", "2025"))
    d26 = parse_match_deliveries("104", _synthetic_match("104", "2026-04-01", "2026"))

    snaps, _, _ = build_over_snapshots(d23 + d24 + d25 + d26)
    keys = [(s["match_id"], s["overs_completed"]) for s in snaps]
    assert len(keys) == len(set(keys))

    split = split_development_and_test(snaps)
    validate_no_match_overlap(split.train_rows, split.eval_rows)
