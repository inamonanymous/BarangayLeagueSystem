from dataclasses import dataclass
from datetime import date
from typing import TypedDict


@dataclass(frozen=True)
class SeasonSnapshot:
    id: int
    year: int
    voter_required: bool
    season_status: str


class SeasonValues(TypedDict):
    name: str
    year: int
    voter_required: bool
    registration_start_date: date | None
    registration_end_date: date | None
    start_date: date | None
    end_date: date | None


class SeasonData(TypedDict):
    id: int
    name: str
    year: int
    voter_required: bool
    registration_start_date: str | None
    registration_end_date: str | None
    start_date: str | None
    end_date: str | None
    season_status: str
    created_at: str | None
    updated_at: str | None


class IncompleteTeam(TypedDict):
    team_name: str
    division_name: str
    roster_count: int
    minimum_roster_size: int
