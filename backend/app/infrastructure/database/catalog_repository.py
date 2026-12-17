from sqlalchemy import func

from app.application.catalogs.types import (
    DivisionData,
    DivisionSnapshot,
    DivisionValues,
    SeasonSnapshot,
    SportData,
    SportSnapshot,
    SportValues,
)
from app.application.common.utils.base_classes import BaseRepository
from app.application.season.types import SeasonData
from app.domain.models.season_sport_divisions import SeasonSportDivision
from app.domain.models.season_sports import SeasonSport
from app.domain.models.seasons import Season
from app.domain.models.season_teams import SeasonTeam
from app.domain.models.statistics import SportStatisticConfiguration, StatisticType
from app.extensions import db


class CatalogRepository(BaseRepository):
    def get_season(self, season_id: int) -> SeasonData | None:
        season = db.session.get(Season, season_id)
        return self._season_data(season) if season is not None else None

    def get_season_snapshot(self, season_id: int) -> SeasonSnapshot | None:
        season = db.session.get(Season, season_id)
        return SeasonSnapshot(season.season_status) if season is not None else None

    def get_season_sport(self, season_sport_id: int) -> SportSnapshot | None:
        sport = db.session.get(SeasonSport, season_sport_id)
        return self._sport_snapshot(sport) if sport is not None else None

    def get_division(self, division_id: int) -> DivisionSnapshot | None:
        division = db.session.get(SeasonSportDivision, division_id)
        return self._division_snapshot(division) if division is not None else None

    def season_sports(self, season_id: int) -> list[SportData]:
        sports = SeasonSport.query.filter_by(season_id=season_id).order_by(SeasonSport.id).all()
        return [self._sport_data(sport) for sport in sports]

    def season_sport_divisions(self, season_sport_id: int) -> list[DivisionData]:
        divisions = (
            SeasonSportDivision.query
            .filter_by(season_sport_id=season_sport_id)
            .order_by(SeasonSportDivision.id)
            .all()
        )
        return [self._division_data(division) for division in divisions]

    def sport_name_exists(self, season_id: int, name: str, exclude_id: int | None = None) -> bool:
        query = SeasonSport.query.filter(
            SeasonSport.season_id == season_id,
            func.lower(SeasonSport.name) == name.lower(),
        )
        if exclude_id is not None:
            query = query.filter(SeasonSport.id != exclude_id)
        return query.first() is not None

    def division_name_exists(self, sport_id: int, name: str, exclude_id: int | None = None) -> bool:
        query = SeasonSportDivision.query.filter(
            SeasonSportDivision.season_sport_id == sport_id,
            func.lower(SeasonSportDivision.name) == name.lower(),
        )
        if exclude_id is not None:
            query = query.filter(SeasonSportDivision.id != exclude_id)
        return query.first() is not None

    def division_assignment_has_teams(self, division_id: int) -> bool:
        return SeasonTeam.query.filter_by(season_sport_division_id=division_id).first() is not None

    def create_sport(self, values: SportValues) -> SportData:
        sport = SeasonSport(**values)
        db.session.add(sport)
        db.session.flush()
        return self._sport_data(sport)

    def update_sport(self, sport_id: int, values: SportValues) -> SportData | None:
        sport = db.session.get(SeasonSport, sport_id)
        if sport is None:
            return None
        sport.name = values["name"]
        sport.description = values["description"]
        db.session.flush()
        return self._sport_data(sport)

    def create_division(self, values: DivisionValues) -> DivisionData:
        division = SeasonSportDivision(**values)
        db.session.add(division)
        db.session.flush()
        return self._division_data(division)

    def update_division(self, division_id: int, values: DivisionValues) -> DivisionData | None:
        division = db.session.get(SeasonSportDivision, division_id)
        if division is None:
            return None
        for field in (
            "name",
            "gender_policy",
            "minimum_age_limit",
            "maximum_age_limit",
            "minimum_roster_size",
            "maximum_roster_size",
        ):
            setattr(division, field, values[field])
        db.session.flush()
        return self._division_data(division)

    def delete_division(self, division_id: int) -> None:
        division = db.session.get(SeasonSportDivision, division_id)
        if division is not None:
            db.session.delete(division)

    def remove_sport_statistics(self, sport_id: int) -> None:
        StatisticType.query.filter_by(season_sport_id=sport_id).delete(synchronize_session=False)
        SportStatisticConfiguration.query.filter_by(season_sport_id=sport_id).delete(synchronize_session=False)

    def delete_sport(self, sport_id: int) -> None:
        sport = db.session.get(SeasonSport, sport_id)
        if sport is not None:
            db.session.delete(sport)

    @staticmethod
    def _season_data(season: Season) -> SeasonData:
        return {
            "id": season.id,
            "name": season.name,
            "year": season.year,
            "voter_required": season.voter_required,
            "registration_start_date": season.registration_start_date.isoformat() if season.registration_start_date else None,
            "registration_end_date": season.registration_end_date.isoformat() if season.registration_end_date else None,
            "start_date": season.start_date.isoformat() if season.start_date else None,
            "end_date": season.end_date.isoformat() if season.end_date else None,
            "season_status": season.season_status,
            "created_at": season.created_at.isoformat() if season.created_at else None,
            "updated_at": season.updated_at.isoformat() if season.updated_at else None,
        }

    @staticmethod
    def _sport_snapshot(sport: SeasonSport) -> SportSnapshot:
        return SportSnapshot(id=sport.id, season_id=sport.season_id)

    @staticmethod
    def _division_snapshot(division: SeasonSportDivision) -> DivisionSnapshot:
        return DivisionSnapshot(id=division.id, season_sport_id=division.season_sport_id)

    @staticmethod
    def _sport_data(sport: SeasonSport) -> SportData:
        return {
            "id": sport.id,
            "season_id": sport.season_id,
            "name": sport.name,
            "description": sport.description,
            "created_at": sport.created_at.isoformat() if sport.created_at else None,
            "updated_at": sport.updated_at.isoformat() if sport.updated_at else None,
        }

    @staticmethod
    def _division_data(division: SeasonSportDivision) -> DivisionData:
        return {
            "id": division.id,
            "season_sport_id": division.season_sport_id,
            "name": division.name,
            "gender_policy": division.gender_policy,
            "minimum_age_limit": division.minimum_age_limit,
            "maximum_age_limit": division.maximum_age_limit,
            "minimum_roster_size": division.minimum_roster_size,
            "maximum_roster_size": division.maximum_roster_size,
            "created_at": division.created_at.isoformat() if division.created_at else None,
            "updated_at": division.updated_at.isoformat() if division.updated_at else None,
        }
