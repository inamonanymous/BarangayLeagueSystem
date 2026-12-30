from datetime import date
from typing import TypedDict


class PlayerValues(TypedDict):
    first_name: str
    middle_name: str
    last_name: str
    birthdate: date
    gender: str
    address: str


class VoterIdData(TypedDict):
    year: int
    voter_number: str


class PlayerData(TypedDict):
    id: int
    first_name: str
    middle_name: str | None
    last_name: str
    birthdate: str
    gender: str
    address: str
    is_archived: bool
    created_at: str | None
    updated_at: str | None


class PlayerSeasonTeam(TypedDict):
    team_id: int
    team_name: str
    season_sport_id: int


class PlayerSeasonStats(TypedDict):
    player_id: int
    player_name: str
    season_id: int
    season_name: str
    season_year: int
    team_id: int | None
    team_name: str | None
    teams: list[PlayerSeasonTeam]
    sport_id: int | None
    games_played: int
    stats: dict[str, float]
    season_averages: dict[str, float]
