from datetime import date

from sqlalchemy.exc import IntegrityError

from app.application.common.utils.base_classes import BaseService
from app.application.season.policies import SeasonConflictError, SeasonPolicy
from app.application.season.types import SeasonData, SeasonValues
from app.infrastructure.database.season_repository import SeasonRepository
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork


class SeasonService(BaseService):
    def __init__(
        self,
        repository: SeasonRepository | None = None,
        policy: SeasonPolicy | None = None,
        unit_of_work: SqlAlchemyUnitOfWork | None = None,
    ) -> None:
        """Configure season persistence, policies, and transaction management."""
        self.repository = repository or SeasonRepository()
        self.policy = policy or SeasonPolicy()
        self.unit_of_work = unit_of_work or SqlAlchemyUnitOfWork()

    def list_seasons(self) -> list[SeasonData]:
        """Return season history in repository order."""
        return self.repository.list_all()

    def create_season(
        self,
        *,
        name: str,
        year: int,
        voter_required: bool = False,
        registration_start_date: date | None = None,
        registration_end_date: date | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> SeasonData:
        """Create a Planning season after validating its details."""
        normalized_name = self.policy.normalize_name(name)
        self.policy.validate_season_details(
            year=year,
            registration_start_date=registration_start_date,
            registration_end_date=registration_end_date,
            start_date=start_date,
            end_date=end_date,
        )

        values: SeasonValues = {
            "name": normalized_name,
            "year": year,
            "voter_required": voter_required,
            "registration_start_date": registration_start_date,
            "registration_end_date": registration_end_date,
            "start_date": start_date,
            "end_date": end_date,
        }
        try:
            with self.unit_of_work:
                self.policy.validate_name_available(self.repository.exists_by_name(normalized_name))
                season = self.repository.create(values)
        except IntegrityError as exc:
            raise SeasonConflictError(
                "A season with that name already exists or conflicts with existing data."
            ) from exc
        return season

    def update_voter_rule(self, season_id: int, voter_required: bool) -> SeasonData:
        """Change the voter requirement before registration starts."""
        with self.unit_of_work:
            season = self.repository.get_for_update(season_id)
            if season is None:
                raise LookupError("Season not found.")
            self.policy.validate_voter_rule_editable(season.season_status)
            updated = self.repository.update_voter_rule(season_id, voter_required)
        return updated

    def transition_season(self, season_id: int, next_status: str) -> SeasonData:
        """Validate readiness and transition a locked season atomically."""
        try:
            with self.unit_of_work:
                season = self.repository.get_for_update(season_id)
                if season is None:
                    raise LookupError("Season not found.")

                normalized_status = self.policy.normalize_status(next_status)
                self.policy.validate_status_transition(season.season_status, normalized_status)
                self.policy.validate_active_season(
                    normalized_status,
                    self.repository.has_active_season(exclude_id=season.id),
                )
                if normalized_status == "ONGOING":
                    if season.voter_required:
                        count = self.repository.count_unverified_adults(
                            season.id, season.year, date.today()
                        )
                        self.policy.validate_voter_readiness(count)
                    self.policy.validate_roster_readiness(
                        self.repository.list_teams_below_minimum_roster_size(season.id)
                    )
                updated = self.repository.update_status(
                    season.id, normalized_status
                )
        except IntegrityError as exc:
            raise SeasonConflictError("Season status conflicts with existing data.") from exc
        return updated