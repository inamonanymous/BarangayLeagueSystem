from dataclasses import dataclass
from datetime import date
from typing import TypedDict


@dataclass(frozen=True)
class DivisionSnapshot:
    season_sport_id: int


@dataclass(frozen=True)
class SeasonSnapshot:
    season_status: str
    registration_start_date: date | None
    registration_end_date: date | None


@dataclass(frozen=True)
class TeamSnapshot:
    id: int
    season_sport_division_id: int
    is_archived: bool


class TeamValues(TypedDict):
    season_sport_division_id: int
    name: str
    barangay: str
    coach_name: str | None
    manager_name: str | None
    team_color: str | None


class TeamUpdateValues(TypedDict):
    name: str
    barangay: str
    coach_name: str | None
    manager_name: str | None
    team_color: str | None


class TeamData(TypedDict):
    id: int
    season_sport_division_id: int
    name: str
    barangay: str
    coach_name: str | None
    manager_name: str | None
    team_color: str | None
    is_archived: bool
    created_at: str | None
    updated_at: str | None
