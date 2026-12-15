from datetime import date, datetime, timezone

from sqlalchemy.exc import IntegrityError

from app.application.common.utils.base_classes import BaseService
from app.application.teams.policies import SeasonTeamConflictError, TeamPolicy
from app.application.teams.types import TeamData, TeamUpdateValues, TeamValues
from app.infrastructure.database.season_team_repository import SeasonTeamRepository
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork


class SeasonTeamService(BaseService):
    def __init__(
        self,
        repository: SeasonTeamRepository | None = None,
        policy: TeamPolicy | None = None,
        unit_of_work: SqlAlchemyUnitOfWork | None = None,
    ) -> None:
        """Configure the team repository, policy, and transaction boundary."""
        self.repository = repository or SeasonTeamRepository()
        self.policy = policy or TeamPolicy()
        self.unit_of_work = unit_of_work or SqlAlchemyUnitOfWork()

    def list_for_division(self, assignment_id: int) -> list[TeamData]:
        """List mapped team data for an existing season division."""
        if self.repository.get_division_assignment(assignment_id) is None:
            raise LookupError("Season division assignment not found.")
        return self.repository.list_for_division(assignment_id)

    def update_team(
        self,
        team_id: int,
        *,
        name: str,
        barangay: str,
        coach_name: str | None = None,
        manager_name: str | None = None,
        team_color: str | None = None,
    ) -> TeamData:
        """Normalize and persist a team edit within its Registration window."""
        try:
            with self.unit_of_work:
                team = self.repository.get_team(team_id)
                if team is None:
                    raise LookupError("Team not found.")
                self.policy.validate_team_editable(team.is_archived)

                assignment = self.repository.get_division_assignment(team.season_sport_division_id)
                if assignment is None:
                    raise LookupError("Season division assignment not found.")
                season = self.repository.get_season_for_assignment(assignment)
                if season is None:
                    raise LookupError("Season not found for team.")
                self.policy.validate_registration(
                    season_status=season.season_status,
                    registration_start_date=season.registration_start_date,
                    registration_end_date=season.registration_end_date,
                    registered_on=date.today(),
                )

                normalized_name = self.policy.normalize_text(name, "Team name", 150)
                self.policy.validate_team_name_available(
                    self.repository.name_exists_for_update(
                        team.season_sport_division_id,
                        normalized_name,
                        exclude_id=team_id,
                    )
                )
                values: TeamUpdateValues = {
                    "name": normalized_name,
                    "barangay": self.policy.normalize_text(barangay, "Barangay", 150),
                    "coach_name": self.policy.normalize_optional_text(coach_name, "Coach name", 150),
                    "manager_name": self.policy.normalize_optional_text(manager_name, "Manager name", 150),
                    "team_color": self.policy.normalize_optional_text(team_color, "Team color", 50),
                }
                updated = self.repository.update_team(team_id, values)
                if updated is None:
                    raise LookupError("Team not found.")
        except IntegrityError as exc:
            raise SeasonTeamConflictError(
                "A team with that name already exists in this division."
            ) from exc
        return updated

    def set_archived(self, team_id: int, archived: bool, actor_id: int) -> TeamData:
        """Archive or restore a team while serializing roster-conflict checks."""
        updated: TeamData
        try:
            with self.unit_of_work:
                self.repository.lock_team_roster(team_id)
                team = self.repository.get_team_for_update(team_id)
                if team is None:
                    raise LookupError("Team not found.")
                assignment = self.repository.get_division_assignment(team.season_sport_division_id)
                if assignment is None:
                    raise LookupError("Season division assignment not found.")
                season = self.repository.get_season_for_assignment(assignment)
                if season is None:
                    raise LookupError("Season not found for team.")
                self.policy.validate_archive_status(season.season_status)
                if not archived and team.is_archived:
                    self.policy.validate_registration(
                        season_status=season.season_status,
                        registration_start_date=season.registration_start_date,
                        registration_end_date=season.registration_end_date,
                        registered_on=date.today(),
                    )
                    self.policy.validate_restore_conflicts(
                        self.repository.list_restore_conflicts(
                            team_id, assignment.season_sport_id
                        )
                    )
                result = self.repository.set_archive_state(
                    team_id,
                    archived,
                    actor_id,
                    datetime.now(timezone.utc).replace(tzinfo=None),
                )
                if result is None:
                    raise LookupError("Team not found.")
                updated = result
        except IntegrityError as exc:
            raise SeasonTeamConflictError("Team archive state could not be updated.") from exc
        return updated

    def register_team(
        self,
        assignment_id: int,
        *,
        name: str,
        barangay: str,
        coach_name: str | None = None,
        manager_name: str | None = None,
        team_color: str | None = None,
        registered_on: date | None = None,
    ) -> TeamData:
        """Create a normalized team during the open Registration window."""
        team: TeamData
        try:
            with self.unit_of_work:
                assignment = self.repository.get_division_assignment(assignment_id)
                if assignment is None:
                    raise LookupError("Season division assignment not found.")
                season = self.repository.get_season_for_assignment(assignment)
                if season is None:
                    raise LookupError("Season not found for division assignment.")
                self.policy.validate_registration(
                    season_status=season.season_status,
                    registration_start_date=season.registration_start_date,
                    registration_end_date=season.registration_end_date,
                    registered_on=registered_on or date.today(),
                )

                normalized_name = self.policy.normalize_text(name, "Team name", 150)
                values: TeamValues = {
                    "season_sport_division_id": assignment_id,
                    "name": normalized_name,
                    "barangay": self.policy.normalize_text(barangay, "Barangay", 150),
                    "coach_name": self.policy.normalize_optional_text(coach_name, "Coach name", 150),
                    "manager_name": self.policy.normalize_optional_text(manager_name, "Manager name", 150),
                    "team_color": self.policy.normalize_optional_text(team_color, "Team color", 50),
                }
                self.policy.validate_team_name_available(
                    self.repository.name_exists(assignment_id, normalized_name)
                )
                team = self.repository.add_team(values)
        except IntegrityError as exc:
            raise SeasonTeamConflictError(
                "A team with that name already exists in this division."
            ) from exc
        return team
