from datetime import date

from app.application.common.utils.base_classes import BasePolicy


class SeasonTeamConflictError(ValueError):
    pass


class TeamPolicy(BasePolicy):
    def validate_team_editable(self, is_archived: bool) -> None:
        """Reject edits to archived teams."""
        if is_archived:
            raise ValueError("Archived teams cannot be edited.")

    def validate_team_name_available(self, name_exists: bool) -> None:
        """Reject a team name already used in its division, including archived teams."""
        if name_exists:
            raise SeasonTeamConflictError("A team with that name already exists in this division.")

    def validate_archive_status(self, season_status: str) -> None:
        """Allow team archive changes only during Registration."""
        if season_status != "REGISTRATION":
            raise ValueError("Teams can only be archived or restored while the season is in Registration.")

    def validate_restore_conflicts(self, conflicts: list[tuple[int, str, int, str]]) -> None:
        """Reject restoration when roster players conflict with another active team."""
        if conflicts:
            details = "; ".join(
                f"{player_name} (player #{player_id}) on {team_name} (team #{team_id})"
                for player_id, player_name, team_id, team_name in conflicts
            )
            raise SeasonTeamConflictError(
                "Team cannot be restored because roster players are on another active team "
                f"in the same sport and season: {details}. Remove them from the other team first."
            )

    def normalize_text(self, value: str, field_name: str, max_length: int) -> str:
        """Trim and validate a required team text field."""
        normalized = value.strip() if isinstance(value, str) else ""
        if not normalized:
            raise ValueError(f"{field_name} is required.")
        if len(normalized) > max_length:
            raise ValueError(f"{field_name} must be {max_length} characters or fewer.")
        return normalized

    def normalize_optional_text(
        self,
        value: str | None,
        field_name: str,
        max_length: int,
    ) -> str | None:
        """Trim an optional team text field and enforce its maximum length."""
        if value is None or not value.strip():
            return None
        normalized = value.strip()
        if len(normalized) > max_length:
            raise ValueError(f"{field_name} must be {max_length} characters or fewer.")
        return normalized

    def validate_registration(
        self,
        *,
        season_status: str,
        registration_start_date: date | None,
        registration_end_date: date | None,
        registered_on: date,
    ) -> None:
        """Validate season status and registration dates for a team write."""
        if season_status != "REGISTRATION":
            raise ValueError("Teams can only register while the season is in Registration.")
        if (registration_start_date is None) != (registration_end_date is None):
            raise ValueError("Season registration dates must both be set or both be empty.")
        if registration_start_date is not None and registration_end_date is not None:
            if not registration_start_date <= registered_on <= registration_end_date:
                raise ValueError("Team registration is outside the season registration window.")
