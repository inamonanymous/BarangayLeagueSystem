from flask import Flask

from app.config import get_config
from app.extensions import init_extensions
from app.api.v1 import register_blueprints
from app.session_cleanup import cleanup_expired_sessions
from app.bootstrap import create_first_admin, init_empty_db
from app.domain.models.roles import Role
from app.domain.models.games import Game, GameResultReopening, ScheduleLock
from app.domain.models.seasons import Season
from app.domain.models.season_sports import SeasonSport
from app.domain.models.season_sport_divisions import SeasonSportDivision
from app.domain.models.season_teams import SeasonTeam
from app.domain.models.players import Player
from app.domain.models.player_voter_ids import PlayerVoterId
from app.domain.models.rosters import Roster
from app.domain.models.season_player_eligibilities import SeasonPlayerEligibility
from app.domain.models.users import User
from app.domain.models.statistics import (
    SportStatisticConfiguration, StatisticType, GameParticipant, PlayerGameStatistic, GameTeamPoints,
)


def create_app(config_name: str = "development") -> Flask:
    app = Flask(__name__)
    app.config.from_object(get_config(config_name))
    if config_name == "production" and app.config["SECRET_KEY"] in ("", app.config["DEFAULT_SECRET_KEY"]):
        raise RuntimeError("Set SECRET_KEY before running in production.")
    init_extensions(app)
    register_blueprints(app)
    app.cli.add_command(cleanup_expired_sessions)
    app.cli.add_command(init_empty_db)
    app.cli.add_command(create_first_admin)

    return app
