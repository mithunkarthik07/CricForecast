"""Tests for Cricsheet delivery parsing and identifier normalisation (Tasks 2.1, 2.2, 2.4)."""

from src.data.delivery_parser import parse_match_deliveries
from src.data.normalise import UNKNOWN_BATTER, normalise_player, normalise_team, normalise_venue


def test_normalise_team_and_venue_aliases() -> None:
    assert normalise_team("Royal Challengers Bangalore") == "Royal Challengers Bengaluru"
    assert normalise_team("Delhi Daredevils") == "Delhi Capitals"
    assert normalise_team("Kings XI Punjab") == "Punjab Kings"
    assert normalise_venue("M Chinnaswamy Stadium, Bangalore") == "M. Chinnaswamy Stadium"
    assert normalise_venue("Feroz Shah Kotla, Delhi") == "Arun Jaitley Stadium"
    assert normalise_player("  ") == UNKNOWN_BATTER


def test_parse_match_deliveries_extras_and_retired_hurt() -> None:
    sample_match = {
        "info": {
            "dates": ["2024-04-01"],
            "season": "2024",
            "venue": "M Chinnaswamy Stadium, Bengaluru",
            "overs": 20,
            "teams": ["Royal Challengers Bangalore", "Chennai Super Kings"],
            "registry": {
                "people": {
                    "V Kohli": "vk01",
                    "F du Plessis": "fdp01",
                    "DL Chahar": "dlc01",
                }
            },
        },
        "innings": [
            {
                "team": "Royal Challengers Bangalore",
                "penalty_runs": {"pre": 5},
                "overs": [
                    {
                        "over": 0,
                        "deliveries": [
                            {
                                "batter": "V Kohli",
                                "non_striker": "F du Plessis",
                                "bowler": "DL Chahar",
                                "runs": {"batter": 0, "extras": 1, "total": 1},
                                "extras": {"wides": 1},
                            },
                            {
                                "batter": "V Kohli",
                                "non_striker": "F du Plessis",
                                "bowler": "DL Chahar",
                                "runs": {"batter": 4, "extras": 1, "total": 5},
                                "extras": {"noballs": 1},
                            },
                            {
                                "batter": "V Kohli",
                                "non_striker": "F du Plessis",
                                "bowler": "DL Chahar",
                                "runs": {"batter": 1, "extras": 0, "total": 1},
                                "wickets": [{"player_out": "F du Plessis", "kind": "retired hurt"}],
                            },
                        ],
                    }
                ],
            }
        ],
    }

    rows = parse_match_deliveries("999001", sample_match)
    assert len(rows) == 3

    wide_row, noball_row, legal_row = rows
    assert wide_row["batting_team"] == "Royal Challengers Bengaluru"
    assert wide_row["bowling_team"] == "Chennai Super Kings"
    assert wide_row["venue"] == "M. Chinnaswamy Stadium"
    assert wide_row["innings_penalty_runs"] == 5

    # Wides and no-balls do not consume legal balls
    assert wide_row["is_legal_ball"] == 0
    assert wide_row["legal_ball_in_over"] == 0
    assert noball_row["is_legal_ball"] == 0
    assert noball_row["legal_ball_in_over"] == 0
    assert legal_row["is_legal_ball"] == 1
    assert legal_row["legal_ball_in_over"] == 1

    # Retired hurt does not count as a wicket, but preserves event metadata
    assert legal_row["is_wicket"] == 0
    assert legal_row["wicket_kind"] == "retired hurt"
    assert legal_row["player_out"] == "F du Plessis"
    assert legal_row["player_out_id"] == "fdp01"
