"""Canonical identifier normalisation for teams, venues, and players (Task 2.2)."""

from __future__ import annotations

UNKNOWN_BATTER = "Unknown"

TEAM_ALIASES: dict[str, str] = {
    "Delhi Daredevils": "Delhi Capitals",
    "Kings XI Punjab": "Punjab Kings",
    "Royal Challengers Bangalore": "Royal Challengers Bengaluru",
    "Rising Pune Supergiants": "Rising Pune Supergiant",
}

VENUE_ALIASES: dict[str, str] = {
    "M Chinnaswamy Stadium, Bangalore": "M. Chinnaswamy Stadium",
    "M Chinnaswamy Stadium, Bengaluru": "M. Chinnaswamy Stadium",
    "M. Chinnaswamy Stadium, Bengaluru": "M. Chinnaswamy Stadium",
    "Feroz Shah Kotla, Delhi": "Arun Jaitley Stadium",
    "Arun Jaitley Stadium, Delhi": "Arun Jaitley Stadium",
    "Punjab Cricket Association Stadium, Mohali, Chandigarh": (
        "Punjab Cricket Association IS Bindra Stadium, Mohali, Chandigarh"
    ),
    "Sardar Patel Stadium, Motera, Ahmedabad": "Narendra Modi Stadium, Ahmedabad",
    "Subrata Roy Sahara Stadium, Pune": "Maharashtra Cricket Association Stadium, Pune",
}


def normalise_team(name: str) -> str:
    """Return canonical IPL franchise name."""
    cleaned = " ".join(str(name).split()).strip()
    return TEAM_ALIASES.get(cleaned, cleaned)


def normalise_venue(name: str) -> str:
    """Return canonical stadium name."""
    cleaned = " ".join(str(name).split()).strip()
    return VENUE_ALIASES.get(cleaned, cleaned)


def normalise_player(name: str | None) -> str:
    """Return canonical player display name or UNKNOWN_BATTER if empty."""
    if name is None:
        return UNKNOWN_BATTER
    cleaned = " ".join(str(name).split()).strip()
    return cleaned if cleaned else UNKNOWN_BATTER
