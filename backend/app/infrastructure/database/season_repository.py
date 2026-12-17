from sqlalchemy import and_, func
from datetime import date

from app.application.common.utils.base_classes import BaseRepository
from app.application.season.types import IncompleteTeam, SeasonData, SeasonSnapshot, SeasonValues
from app.domain.models.players import Player
from app.domain.models.player_voter_ids import PlayerVoterId
from app.domain.models.rosters import Roster
from app.domain.models.season_player_eligibilities import SeasonPlayerEligibility
from app.domain.models.seasons import Season
from app.domain.models.season_sport_divisions import SeasonSportDivision
from app.domain.models.season_sports import SeasonSport
from app.domain.models.season_teams import SeasonTeam
from app.extensions import db
from app.application.rosters.policies import RosterPolicy


class SeasonRepository(BaseRepository):
    def list_all(self) -> list[SeasonData]:
        seasons = Season.query.order_by(Season.year.desc(), Season.id.desc()).all()
        return [self._season_data(season) for season in seasons]

    def get_for_update(self, season_id: int) -> SeasonSnapshot | None:
        season = Season.query.filter_by(id=season_id).populate_existing().with_for_update().first()
        if season is None:
            return None
        return SeasonSnapshot(
            id=season.id, year=season.year, voter_required=season.voter_required,
            season_status=season.season_status,
        )

    def exists_by_name(self, name: str) -> bool:
        return Season.query.filter_by(name=name).first() is not None

    def has_active_season(self, *, exclude_id: int | None = None) -> bool:
        query = Season.query.filter(
            Season.season_status.in_(("REGISTRATION", "ONGOING"))
        )
        if exclude_id is not None:
            query = query.filter(Season.id != exclude_id)
        return query.first() is not None

    def count_unverified_adults(self, season_id: int, year: int, today: date) -> int:
        rows = (
            db.session.query(Player, PlayerVoterId, SeasonPlayerEligibility)
            .join(Roster, Roster.player_id == Player.id)
            .join(SeasonTeam, SeasonTeam.id == Roster.season_team_id)
            .join(SeasonSportDivision, SeasonSportDivision.id == SeasonTeam.season_sport_division_id)
            .join(SeasonSport, SeasonSport.id == SeasonSportDivision.season_sport_id)
            .outerjoin(PlayerVoterId, and_(PlayerVoterId.player_id == Player.id, PlayerVoterId.year == year))
            .outerjoin(SeasonPlayerEligibility, and_(
                SeasonPlayerEligibility.player_id == Player.id, SeasonPlayerEligibility.season_id == season_id,
            ))
            .filter(SeasonSport.season_id == season_id, SeasonTeam.is_archived.is_(False), Player.is_archived.is_(False))
            .all()
        )
        return len({
            player.id for player, voter, eligibility in rows
            if RosterPolicy.is_adult(player.birthdate, today)
            and (voter is None or eligibility is None or not eligibility.is_voter_verified
                 or eligibility.voter_number != voter.voter_number)
        })

    def list_teams_below_minimum_roster_size(self, season_id: int) -> list[IncompleteTeam]:
        active_player_count = func.count(Player.id)
        rows = (
            db.session.query(
                SeasonTeam.name.label("team_name"),
                SeasonSportDivision.name.label("division_name"),
                active_player_count.label("roster_count"),
                SeasonSportDivision.minimum_roster_size.label("minimum_roster_size"),
            )
            .join(
                SeasonSportDivision,
                SeasonTeam.season_sport_division_id == SeasonSportDivision.id,
            )
            .join(SeasonSport, SeasonSportDivision.season_sport_id == SeasonSport.id)
            .outerjoin(Roster, Roster.season_team_id == SeasonTeam.id)
            .outerjoin(
                Player,
                and_(Player.id == Roster.player_id, Player.is_archived.is_(False)),
            )
            .filter(
                SeasonSport.season_id == season_id,
                SeasonTeam.is_archived.is_(False),
            )
            .group_by(
                SeasonTeam.id,
                SeasonTeam.name,
                SeasonSportDivision.id,
                SeasonSportDivision.name,
                SeasonSportDivision.minimum_roster_size,
            )
            .having(active_player_count < SeasonSportDivision.minimum_roster_size)
            .order_by(SeasonSportDivision.name.asc(), SeasonTeam.name.asc())
            .all()
        )
        return [
            {
                "team_name": row.team_name,
                "division_name": row.division_name,
                "roster_count": row.roster_count,
                "minimum_roster_size": row.minimum_roster_size,
            }
            for row in rows
        ]

    def create(self, values: SeasonValues) -> SeasonData:
        season = Season(**values, season_status="PLANNING")
        db.session.add(season)
        db.session.flush()
        return self._season_data(season)

    def update_status(self, season_id: int, status: str) -> SeasonData:
        season = self._require_season(season_id)
        season.season_status = status
        db.session.flush()
        return self._season_data(season)

    def update_voter_rule(self, season_id: int, voter_required: bool) -> SeasonData:
        season = self._require_season(season_id)
        season.voter_required = voter_required
        db.session.flush()
        return self._season_data(season)

    @staticmethod
    def _require_season(season_id: int) -> Season:
        season = db.session.get(Season, season_id)
        if season is None:
            raise LookupError("Season not found.")
        return season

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