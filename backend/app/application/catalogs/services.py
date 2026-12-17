from sqlalchemy.exc import IntegrityError

from app.application.catalogs.policies import CatalogConflictError, CatalogPolicy
from app.application.catalogs.types import (
    DivisionData,
    DivisionValues,
    SeasonConfigurationData,
    SportConfigurationData,
    SportData,
    SportSnapshot,
    SportValues,
)
from app.application.common.utils.base_classes import BaseService
from app.infrastructure.database.catalog_repository import CatalogRepository
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork


class CatalogService(BaseService):
    def __init__(
        self,
        repository: CatalogRepository | None = None,
        policy: CatalogPolicy | None = None,
        unit_of_work: SqlAlchemyUnitOfWork | None = None,
    ) -> None:
        """Configure catalog persistence, business rules, and transaction management."""
        self.repository = repository or CatalogRepository()
        self.policy = policy or CatalogPolicy()
        self.unit_of_work = unit_of_work or SqlAlchemyUnitOfWork()

    def get_season_configuration(self, season_id: int) -> SeasonConfigurationData:
        """Return season sports and divisions as mapped response data."""
        season = self.repository.get_season(season_id)
        if season is None:
            raise LookupError("Season not found.")
        sports: list[SportConfigurationData] = [
            {
                **sport,
                "divisions": self.repository.season_sport_divisions(sport["id"]),
            }
            for sport in self.repository.season_sports(season_id)
        ]
        return {"season": season, "sports": sports}

    def create_sport(
        self, season_id: int, *, name: str, description: str | None = None,
    ) -> SportData:
        """Create a sport within a configurable season."""
        try:
            with self.unit_of_work:
                self._validate_season(season_id)
                normalized_name = self.policy.normalize_name(name, "Sport")
                normalized_description = self.policy.normalize_description(description)
                self.policy.validate_sport_name_available(
                    self.repository.sport_name_exists(season_id, normalized_name)
                )
                values: SportValues = {
                    "season_id": season_id,
                    "name": normalized_name,
                    "description": normalized_description,
                }
                sport = self.repository.create_sport(values)
        except IntegrityError as exc:
            raise CatalogConflictError(
                "Sport could not be saved because of a database constraint."
            ) from exc
        return sport

    def update_sport(
        self, season_id: int, sport_id: int, *, name: str, description: str | None = None,
    ) -> SportData:
        """Update a sport after validating its season ownership."""
        try:
            with self.unit_of_work:
                self._validate_season(season_id)
                sport = self._get_sport(season_id, sport_id)
                normalized_name = self.policy.normalize_name(name, "Sport")
                normalized_description = self.policy.normalize_description(description)
                self.policy.validate_sport_name_available(
                    self.repository.sport_name_exists(season_id, normalized_name, exclude_id=sport_id)
                )
                values: SportValues = {
                    "season_id": sport.season_id,
                    "name": normalized_name,
                    "description": normalized_description,
                }
                updated = self.repository.update_sport(sport_id, values)
                if updated is None:
                    raise LookupError("Sport not found for this season.")
        except IntegrityError as exc:
            raise CatalogConflictError(
                "Sport could not be saved because of a database constraint."
            ) from exc
        return updated

    def create_division(
        self,
        sport_id: int,
        *,
        name: str,
        minimum_roster_size: int,
        maximum_roster_size: int,
        gender_policy: str = "ANY",
        minimum_age_limit: int = 0,
        maximum_age_limit: int = 0,
    ) -> DivisionData:
        """Create a division within a configurable season sport."""
        try:
            with self.unit_of_work:
                sport = self._get_configurable_sport(sport_id)
                (
                    normalized_name,
                    normalized_gender_policy,
                    normalized_minimum_roster_size,
                    normalized_maximum_roster_size,
                    normalized_minimum_age_limit,
                    normalized_maximum_age_limit,
                ) = self._normalize_division(
                    name,
                    gender_policy,
                    minimum_roster_size,
                    maximum_roster_size,
                    minimum_age_limit,
                    maximum_age_limit,
                )
                self.policy.validate_division_name_available(
                    self.repository.division_name_exists(sport.id, normalized_name)
                )
                values: DivisionValues = {
                    "season_sport_id": sport.id,
                    "name": normalized_name,
                    "gender_policy": normalized_gender_policy,
                    "minimum_roster_size": normalized_minimum_roster_size,
                    "maximum_roster_size": normalized_maximum_roster_size,
                    "minimum_age_limit": normalized_minimum_age_limit,
                    "maximum_age_limit": normalized_maximum_age_limit,
                }
                division = self.repository.create_division(values)
        except IntegrityError as exc:
            raise CatalogConflictError(
                "Division could not be saved because of a database constraint."
            ) from exc
        return division

    def update_division(
        self,
        sport_id: int,
        division_id: int,
        *,
        name: str,
        minimum_roster_size: int,
        maximum_roster_size: int,
        gender_policy: str = "ANY",
        minimum_age_limit: int = 0,
        maximum_age_limit: int = 0,
    ) -> DivisionData:
        """Update a division after validating its season-sport ownership."""
        try:
            with self.unit_of_work:
                sport = self._get_configurable_sport(sport_id)
                division = self.repository.get_division(division_id)
                if division is None or division.season_sport_id != sport.id:
                    raise LookupError("Division not found for this season sport.")
                (
                    normalized_name,
                    normalized_gender_policy,
                    normalized_minimum_roster_size,
                    normalized_maximum_roster_size,
                    normalized_minimum_age_limit,
                    normalized_maximum_age_limit,
                ) = self._normalize_division(
                    name,
                    gender_policy,
                    minimum_roster_size,
                    maximum_roster_size,
                    minimum_age_limit,
                    maximum_age_limit,
                )
                self.policy.validate_division_name_available(
                    self.repository.division_name_exists(
                        sport.id,
                        normalized_name,
                        exclude_id=division_id,
                    )
                )
                values: DivisionValues = {
                    "season_sport_id": sport.id,
                    "name": normalized_name,
                    "gender_policy": normalized_gender_policy,
                    "minimum_roster_size": normalized_minimum_roster_size,
                    "maximum_roster_size": normalized_maximum_roster_size,
                    "minimum_age_limit": normalized_minimum_age_limit,
                    "maximum_age_limit": normalized_maximum_age_limit,
                }
                updated = self.repository.update_division(division_id, values)
                if updated is None:
                    raise LookupError("Division not found for this season sport.")
        except IntegrityError as exc:
            raise CatalogConflictError(
                "Division could not be saved because of a database constraint."
            ) from exc
        return updated

    def remove_sport_from_season(self, season_id: int, sport_id: int) -> None:
        """Remove an unassigned sport and its configuration atomically."""
        try:
            with self.unit_of_work:
                self._validate_season(season_id)
                sport = self._get_sport(season_id, sport_id)
                divisions = self.repository.season_sport_divisions(sport.id)
                has_teams = any(
                    self.repository.division_assignment_has_teams(division["id"])
                    for division in divisions
                )
                self.policy.validate_sport_removable(has_teams)
                for division in divisions:
                    self.repository.delete_division(division["id"])
                self.repository.remove_sport_statistics(sport.id)
                self.repository.delete_sport(sport.id)
        except IntegrityError as exc:
            raise CatalogConflictError("Sport could not be removed.") from exc

    def remove_division_from_season_sport(self, sport_id: int, division_id: int) -> None:
        """Remove an unassigned division from a configurable season sport."""
        try:
            with self.unit_of_work:
                self._get_configurable_sport(sport_id)
                division = self.repository.get_division(division_id)
                if division is None or division.season_sport_id != sport_id:
                    raise LookupError("Division not found for this season sport.")
                self.policy.validate_division_removable(
                    self.repository.division_assignment_has_teams(division.id)
                )
                self.repository.delete_division(division.id)
        except IntegrityError as exc:
            raise CatalogConflictError("Division could not be removed.") from exc

    def _validate_season(self, season_id: int) -> None:
        """Require the season to exist and still allow configuration changes."""
        season = self.repository.get_season_snapshot(season_id)
        if season is None:
            raise LookupError("Season not found.")
        self.policy.validate_season_configurable(season.season_status)

    def _get_sport(self, season_id: int, sport_id: int) -> SportSnapshot:
        """Load a sport only when it belongs to the requested season."""
        sport = self.repository.get_season_sport(sport_id)
        if sport is None or sport.season_id != season_id:
            raise LookupError("Sport not found for this season.")
        return sport

    def _get_configurable_sport(self, sport_id: int) -> SportSnapshot:
        """Load a sport whose owning season is configurable."""
        sport = self.repository.get_season_sport(sport_id)
        if sport is None:
            raise LookupError("Season sport not found.")
        self._validate_season(sport.season_id)
        return sport

    def _normalize_division(
        self,
        name: str,
        gender_policy: str,
        minimum_roster_size: int,
        maximum_roster_size: int,
        minimum_age: int,
        maximum_age: int,
    ) -> tuple[str, str, int, int, int, int]:
        """Normalize and validate a division's name, policy, sizes, and age limits."""
        return (
            self.policy.normalize_name(name, "Division"),
            self.policy.validate_division(
                gender_policy,
                minimum_roster_size,
                maximum_roster_size,
                minimum_age,
                maximum_age,
            ),
            minimum_roster_size,
            maximum_roster_size,
            minimum_age,
            maximum_age,
        )
