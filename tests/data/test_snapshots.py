"""Tests for first-innings eligibility and over-end snapshots (Tasks 2.3-2.7)."""

from src.data.delivery_parser import parse_match_deliveries
from src.data.normalise import UNKNOWN_BATTER
from src.data.snapshots import (
    build_over_snapshots,
    evaluate_first_innings_eligibility,
    filter_development_snapshots,
)
from src.models.splits import build_validation_splits, split_development_and_test


def _make_over(
    over_num: int,
    *,
    batter: str = "Batter A",
    non_striker: str = "Batter B",
    runs_per_ball: int = 1,
    wicket_on_last: bool = False,
    wicket_kind: str = "caught",
    player_out: str | None = None,
    legal_balls: int = 6,
) -> dict:
    deliveries = []
    for idx in range(legal_balls):
        d = {
            "batter": batter,
            "non_striker": non_striker,
            "bowler": "Bowler X",
            "runs": {"batter": runs_per_ball, "extras": 0, "total": runs_per_ball},
        }
        if wicket_on_last and idx == legal_balls - 1:
            d["wickets"] = [{"player_out": player_out or batter, "kind": wicket_kind}]
        deliveries.append(d)
    return {"over": over_num, "deliveries": deliveries}


def _make_match(
    match_id: str,
    season: str,
    *,
    overs_count: int = 20,
    allocated_overs: int = 20,
    super_over: bool = False,
    all_out_on_last_over: bool = False,
    wicket_on_over_0_last_ball: bool = False,
) -> list[dict]:
    overs = []
    for ov in range(overs_count):
        if ov == 0 and wicket_on_over_0_last_ball:
            overs.append(_make_over(ov, wicket_on_last=True, player_out="Batter A"))
        elif all_out_on_last_over and ov == overs_count - 1:
            # 10 wickets on the final over (simulated via 10 deliveries in over)
            deliveries = []
            for w_idx in range(10):
                deliveries.append(
                    {
                        "batter": f"Tail {w_idx}",
                        "non_striker": "Batter B",
                        "bowler": "Bowler X",
                        "runs": {"batter": 0, "extras": 0, "total": 0},
                        "wickets": [{"player_out": f"Tail {w_idx}", "kind": "bowled"}],
                    }
                )
            overs.append({"over": ov, "deliveries": deliveries})
        else:
            overs.append(_make_over(ov, batter="Batter C" if ov > 0 and wicket_on_over_0_last_ball else "Batter A"))

    data = {
        "info": {
            "dates": [f"{season}-04-10"],
            "season": season,
            "venue": "Wankhede Stadium, Mumbai",
            "overs": allocated_overs,
            "teams": ["Mumbai Indians", "Chennai Super Kings"],
        },
        "innings": [
            {
                "team": "Mumbai Indians",
                "super_over": super_over,
                "overs": overs,
            }
        ],
    }
    return parse_match_deliveries(match_id, data)


def test_eligibility_excludes_super_over_reduced_and_incomplete() -> None:
    super_rows = _make_match("1", "2024", overs_count=1, super_over=True)
    ok, reason, _ = evaluate_first_innings_eligibility(super_rows)
    assert not ok and reason == "super_over_first_innings"

    reduced_rows = _make_match("2", "2024", overs_count=15, allocated_overs=15)
    ok, reason, _ = evaluate_first_innings_eligibility(reduced_rows)
    assert not ok and reason == "reduced_first_innings_allocation"

    incomplete_rows = _make_match("3", "2024", overs_count=14, allocated_overs=20)
    ok, reason, _ = evaluate_first_innings_eligibility(incomplete_rows)
    assert not ok and reason == "incomplete_first_innings"


def test_early_all_out_is_eligible_and_skips_completed_over() -> None:
    all_out_rows = _make_match("10", "2024", overs_count=17, all_out_on_last_over=True)
    snapshots, exclusions, _ = build_over_snapshots(all_out_rows)
    assert not exclusions
    # Overs 1..16 emitted; over 17 (all-out completed innings) is skipped
    assert [s["overs_completed"] for s in snapshots] == list(range(1, 17))
    assert all(s["wickets_lost"] < 10 for s in snapshots)


def test_last_ball_wicket_marks_incoming_batter_unknown_without_lookahead() -> None:
    rows = _make_match("20", "2024", overs_count=20, wicket_on_over_0_last_ball=True)
    snapshots, exclusions, _ = build_over_snapshots(rows)
    assert not exclusions
    assert len(snapshots) == 19

    ov1 = snapshots[0]
    assert ov1["overs_completed"] == 1
    assert ov1["wickets_lost"] == 1
    assert ov1["batter_a"] == "Batter B"
    assert ov1["batter_b"] == UNKNOWN_BATTER
    assert ov1["runs_b"] == 0
    assert ov1["balls_b"] == 0


def test_development_filter_and_splits_compatibility() -> None:
    rows = (
        _make_match("101", "2023")
        + _make_match("102", "2024")
        + _make_match("103", "2025")
        + _make_match("104", "2026")
    )
    snapshots, _, _ = build_over_snapshots(rows)
    dev = filter_development_snapshots(snapshots)
    assert {s["season"] for s in dev} == {"2023", "2024", "2025"}

    val_a, val_b = build_validation_splits(dev)
    assert val_a.train_seasons == ("2023",)
    assert val_a.eval_seasons == ("2024",)
    assert val_b.train_seasons == ("2023", "2024")
    assert val_b.eval_seasons == ("2025",)

    final_split = split_development_and_test(snapshots)
    assert {s["season"] for s in final_split.eval_rows} == {"2026"}
