from dataclasses import dataclass
from typing import TypedDict

from app.application.season.types import SeasonData


@dataclass(frozen=True)
class SeasonSnapshot:
    season_status: str


@dataclass(frozen=True)
class SportSnapshot:
    id: int
    season_id: int


@dataclass(frozen=True)
class DivisionSnapshot:
    id: int
    season_sport_id: int


class SportValues(TypedDict):
    season_id: int
    name: str
    description: str | None


class DivisionValues(TypedDict):
    season_sport_id: int
    name: str
    gender_policy: str
    minimum_age_limit: int
    maximum_age_limit: int
    minimum_roster_size: int
    maximum_roster_size: int


class SportData(TypedDict):
    id: int
    season_id: int
    name: str
    description: str | None
    created_at: str | None
    updated_at: str | None


class DivisionData(TypedDict):
    id: int
    season_sport_id: int
    name: str
    gender_policy: str
    minimum_age_limit: int | None
    maximum_age_limit: int | None
    minimum_roster_size: int
    maximum_roster_size: int
    created_at: str | None
    updated_at: str | None


class SportConfigurationData(SportData):
    divisions: list[DivisionData]


class SeasonConfigurationData(TypedDict):
    season: SeasonData
    sports: list[SportConfigurationData]
