from datetime import datetime

from sqlalchemy import func
from sqlalchemy.orm import aliased

from app.application.common.utils.base_classes import BaseRepository
from app.application.teams.types import (
    DivisionSnapshot,
    SeasonSnapshot,
    TeamData,
    TeamSnapshot,
    TeamUpdateValues,
    TeamValues,
)
from app.domain.models.players import Player
from app.domain.models.rosters import Roster
from app.domain.models.season_sport_divisions import SeasonSportDivision
from app.domain.models.season_sports import SeasonSport
from app.domain.models.seasons import Season
from app.domain.models.season_teams import SeasonTeam
from app.extensions import db
from app.infrastructure.database.team_roster_lock import lock_team_roster


class SeasonTeamRepository(BaseRepository):
    def lock_team_roster(self, team_id: int) -> None:
        lock_team_roster(team_id)

    def get_team(self, team_id: int) -> TeamSnapshot | None:
        team = db.session.get(SeasonTeam, team_id)
        return self._team_snapshot(team) if team is not None else None

    def get_team_for_update(self, team_id: int) -> TeamSnapshot | None:
        team = SeasonTeam.query.filter_by(id=team_id).populate_existing().with_for_update().first()
        return self._team_snapshot(team) if team is not None else None

    def get_division_assignment(self, assignment_id: int) -> DivisionSnapshot | None:
        assignment = db.session.get(SeasonSportDivision, assignment_id)
        return DivisionSnapshot(assignment.season_sport_id) if assignment is not None else None

    def get_season_for_assignment(self, assignment: DivisionSnapshot) -> SeasonSnapshot | None:
        season_sport = db.session.get(SeasonSport, assignment.season_sport_id)
        if season_sport is None:
            return None
        season = db.session.get(Season, season_sport.season_id)
        if season is None:
            return None
        return SeasonSnapshot(
            season_status=season.season_status,
            registration_start_date=season.registration_start_date,
            registration_end_date=season.registration_end_date,
        )

    def list_for_division(self, assignment_id: int) -> list[TeamData]:
        teams = (
            SeasonTeam.query
            .filter_by(season_sport_division_id=assignment_id)
            .order_by(SeasonTeam.name.asc(), SeasonTeam.id.asc())
            .all()
        )
        return [self._team_data(team) for team in teams]

    def list_restore_conflicts(
        self, team_id: int, season_sport_id: int,
    ) -> list[tuple[int, str, int, str]]:
        original_roster = aliased(Roster)
        rows = (
            db.session.query(Player, SeasonTeam)
            .join(Roster, Roster.player_id == Player.id)
            .join(original_roster, original_roster.player_id == Player.id)
            .join(SeasonTeam, SeasonTeam.id == Roster.season_team_id)
            .join(SeasonSportDivision, SeasonSportDivision.id == SeasonTeam.season_sport_division_id)
            .filter(
                original_roster.season_team_id == team_id,
                SeasonTeam.id != team_id,
                SeasonTeam.is_archived.is_(False),
                SeasonSportDivision.season_sport_id == season_sport_id,
            )
            .order_by(Player.last_name, Player.first_name, Player.id, SeasonTeam.name, SeasonTeam.id)
            .with_for_update()
            .all()
        )
        return [
            (player.id, " ".join(part for part in (player.first_name, player.middle_name, player.last_name) if part),
             team.id, team.name)
            for player, team in rows
        ]

    def name_exists(self, assignment_id: int, name: str) -> bool:
        return (
            SeasonTeam.query
            .filter(
                SeasonTeam.season_sport_division_id == assignment_id,
                func.lower(SeasonTeam.name) == name.casefold(),
            )
            .first()
            is not None
        )

    def name_exists_for_update(self, assignment_id: int, name: str, exclude_id: int) -> bool:
        return (
            SeasonTeam.query
            .filter(
                SeasonTeam.season_sport_division_id == assignment_id,
                func.lower(SeasonTeam.name) == name.casefold(),
                SeasonTeam.id != exclude_id,
            )
            .first()
            is not None
        )

    def add_team(self, values: TeamValues) -> TeamData:
        team = SeasonTeam(**values)
        db.session.add(team)
        db.session.flush()
        return self._team_data(team)

    def update_team(self, team_id: int, values: TeamUpdateValues) -> TeamData | None:
        team = db.session.get(SeasonTeam, team_id)
        if team is None:
            return None
        for field, value in values.items():
            setattr(team, field, value)
        db.session.flush()
        return self._team_data(team)

    def set_archive_state(
        self, team_id: int, archived: bool, actor_id: int, now: datetime,
    ) -> TeamData | None:
        team = db.session.get(SeasonTeam, team_id)
        if team is None:
            return None
        team.is_archived = archived
        team.archived_at = now if archived else None
        team.archived_by = actor_id if archived else None
        db.session.flush()
        return self._team_data(team)

    @staticmethod
    def _team_snapshot(team: SeasonTeam) -> TeamSnapshot:
        return TeamSnapshot(
            id=team.id,
            season_sport_division_id=team.season_sport_division_id,
            is_archived=team.is_archived,
        )

    @staticmethod
    def _team_data(team: SeasonTeam) -> TeamData:
        return {
            "id": team.id,
            "season_sport_division_id": team.season_sport_division_id,
            "name": team.name,
            "barangay": team.barangay,
            "coach_name": team.coach_name,
            "manager_name": team.manager_name,
            "team_color": team.team_color,
            "is_archived": team.is_archived,
            "created_at": team.created_at.isoformat() if team.created_at else None,
            "updated_at": team.updated_at.isoformat() if team.updated_at else None,
        }
