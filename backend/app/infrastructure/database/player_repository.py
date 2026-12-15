from datetime import date, datetime

from sqlalchemy import func

from app.application.common.utils.base_classes import BaseRepository
from app.application.players.types import PlayerData, PlayerValues, VoterIdData
from app.domain.models.players import Player
from app.domain.models.player_voter_ids import PlayerVoterId
from app.domain.models.season_player_eligibilities import SeasonPlayerEligibility
from app.domain.models.seasons import Season
from app.extensions import db


class PlayerRepository(BaseRepository):
    def lock_player(self, player_id: int) -> None:
        if Player.query.filter_by(id=player_id).populate_existing().with_for_update().first() is None:
            raise LookupError("Player not found.")

    def list_voter_ids(self, player_id: int) -> list[VoterIdData]:
        rows = PlayerVoterId.query.filter_by(player_id=player_id).order_by(PlayerVoterId.year.desc()).all()
        return [VoterIdData(year=row.year, voter_number=row.voter_number) for row in rows]

    def save_voter_id(self, player_id: int, year: int, number: str) -> None:
        record = PlayerVoterId.query.filter_by(player_id=player_id, year=year).first()
        if record is None:
            record = PlayerVoterId(player_id=player_id, year=year, voter_number=number, normalized_number=number.casefold())
            db.session.add(record)
        elif record.voter_number == number:
            return
        else:
            record.voter_number = number
            record.normalized_number = number.casefold()
        season_ids = db.session.query(Season.id).filter(Season.year == year)
        SeasonPlayerEligibility.query.filter(
            SeasonPlayerEligibility.player_id == player_id,
            SeasonPlayerEligibility.season_id.in_(season_ids),
        ).update({"is_voter_verified": False, "verified_by": None, "verified_at": None}, synchronize_session=False)
        db.session.flush()

    def list_players(self, *, include_archived: bool = False) -> list[PlayerData]:
        query = Player.query
        if not include_archived:
            query = query.filter_by(is_archived=False)
        players = query.order_by(Player.last_name.asc(), Player.first_name.asc(), Player.id.asc()).all()
        return [self._player_data(player) for player in players]

    def get(self, player_id: int) -> PlayerData | None:
        player = db.session.get(Player, player_id)
        return self._player_data(player) if player is not None else None

    def identity_exists(
        self,
        first_name: str,
        middle_name: str,
        last_name: str,
        birthdate: date,
        *,
        exclude_id: int | None = None,
    ) -> bool:
        query = Player.query.filter(
            func.lower(Player.first_name) == first_name.casefold(),
            func.lower(Player.middle_name) == middle_name.casefold(),
            func.lower(Player.last_name) == last_name.casefold(),
            Player.birthdate == birthdate,
        )
        if exclude_id is not None:
            query = query.filter(Player.id != exclude_id)
        return query.first() is not None

    def create(self, values: PlayerValues) -> PlayerData:
        player = Player(**values)
        db.session.add(player)
        db.session.flush()
        return self._player_data(player)

    def update(self, player_id: int, values: PlayerValues) -> PlayerData:
        player = self._require_player(player_id)
        for key, value in values.items():
            setattr(player, key, value)
        db.session.flush()
        return self._player_data(player)

    def set_archived(
        self, player_id: int, archived: bool, actor_id: int, now: datetime,
    ) -> PlayerData:
        player = self._require_player(player_id)
        player.is_archived = archived
        player.archived_at = now if archived else None
        player.archived_by = actor_id if archived else None
        db.session.flush()
        return self._player_data(player)

    def _require_player(self, player_id: int) -> Player:
        player = db.session.get(Player, player_id)
        if player is None:
            raise LookupError("Player not found.")
        return player

    @staticmethod
    def _player_data(player: Player) -> PlayerData:
        return PlayerData(**player.to_dict())

    def get_player_season_stats(self, player_id: int, season_id: int, sport_id: int | None = None) -> dict:
        """Get aggregated player statistics for a specific season, optionally filtered by sport."""
        from app.domain.models.statistics import GameParticipant, PlayerGameStatistic, StatisticType
        from app.domain.models.season_sports import SeasonSport
        from app.domain.models.season_sport_divisions import SeasonSportDivision
        from app.domain.models.season_teams import SeasonTeam
        from app.domain.models.rosters import Roster
        from app.domain.models.games import Game
        from app.domain.models.seasons import Season
        from decimal import Decimal
        
        # Verify player exists
        player = db.session.get(Player, player_id)
        if player is None:
            raise LookupError("Player not found.")
        
        # Verify season exists
        season = db.session.get(Season, season_id)
        if season is None:
            raise LookupError("Season not found.")
        
        # Get season-sports for this season, optionally filtered by sport_id
        season_sports_query = db.session.query(SeasonSport.id).filter_by(season_id=season_id)
        if sport_id is not None:
            season_sports_query = season_sports_query.filter(SeasonSport.id == sport_id)
        season_sports = season_sports_query.all()
        
        if not season_sports:
            return {
                "player_id": player.id,
                "player_name": f"{player.first_name} {player.middle_name or ''} {player.last_name}".strip(),
                "season_id": season.id,
                "season_name": season.name,
                "season_year": season.year,
                "team_id": None,
                "team_name": None,
                "sport_id": sport_id,
                "games_played": 0,
                "stats": {},
                "season_averages": {},
            }
        
        season_sport_ids = [row.id for row in season_sports]
        
        # Find teams for this player in these season-sports
        # Path: Roster → SeasonTeam → SeasonSportDivision → SeasonSport
        player_teams = (
            db.session.query(SeasonTeam.id, SeasonTeam.name)
            .join(Roster, Roster.season_team_id == SeasonTeam.id)
            .join(SeasonSportDivision, SeasonSportDivision.id == SeasonTeam.season_sport_division_id)
            .join(SeasonSport, SeasonSport.id == SeasonSportDivision.season_sport_id)
            .filter(
                Roster.player_id == player_id,
                SeasonSport.id.in_(season_sport_ids),
            )
            .all()
        )
        
        team_id = None
        team_name = None
        if player_teams:
            team_id, team_name = player_teams[0]
        
        # Get all divisions for these season-sports
        divisions = (
            db.session.query(SeasonSportDivision.id)
            .filter(SeasonSportDivision.season_sport_id.in_(season_sport_ids))
            .all()
        )
        
        division_ids = [row.id for row in divisions]
        if not division_ids:
            return {
                "player_id": player.id,
                "player_name": f"{player.first_name} {player.middle_name or ''} {player.last_name}".strip(),
                "season_id": season.id,
                "season_name": season.name,
                "season_year": season.year,
                "team_id": team_id,
                "team_name": team_name,
                "sport_id": sport_id,
                "games_played": 0,
                "stats": {},
                "season_averages": {},
            }
        
        # Get all games for these divisions
        games = (
            db.session.query(Game.id)
            .filter(Game.season_sport_division_id.in_(division_ids))
            .all()
        )
        
        game_ids = [row.id for row in games]
        
        # Get all participant records for this player in these games
        participants = (
            db.session.query(GameParticipant.id)
            .filter(
                GameParticipant.player_id == player_id,
                GameParticipant.game_id.in_(game_ids),
            )
            .all()
        )
        
        if not participants:
            return {
                "player_id": player.id,
                "player_name": f"{player.first_name} {player.middle_name or ''} {player.last_name}".strip(),
                "season_id": season.id,
                "season_name": season.name,
                "season_year": season.year,
                "team_id": team_id,
                "team_name": team_name,
                "sport_id": sport_id,
                "games_played": 0,
                "stats": {},
                "season_averages": {},
            }
        
        participant_ids = [row.id for row in participants]
        games_played = len(set((p[0] for p in db.session.query(GameParticipant.game_id).filter(GameParticipant.id.in_(participant_ids)).all())))
        
        # Get all statistics for these participants
        stats_rows = (
            db.session.query(
                StatisticType.name,
                StatisticType.abbreviation,
                StatisticType.is_scoring,
                PlayerGameStatistic.value,
            )
            .join(PlayerGameStatistic, PlayerGameStatistic.statistic_type_id == StatisticType.id)
            .filter(PlayerGameStatistic.participant_id.in_(participant_ids))
            .all()
        )
        
        # Aggregate stats
        stat_totals = {}
        for name, abbr, is_scoring, value in stats_rows:
            if name not in stat_totals:
                stat_totals[name] = Decimal(0)
            stat_totals[name] += Decimal(str(value))
        
        # Build flat stats dictionaries
        stats_flat = {}
        averages_flat = {}
        for stat_name, total_value in sorted(stat_totals.items()):
            stats_flat[stat_name] = float(total_value)
            average_value = total_value / games_played if games_played > 0 else 0
            averages_flat[stat_name] = float(average_value)
        
        return {
            "player_id": player.id,
            "player_name": f"{player.first_name} {player.middle_name or ''} {player.last_name}".strip(),
            "season_id": season.id,
            "season_name": season.name,
            "season_year": season.year,
            "team_id": team_id,
            "team_name": team_name,
            "sport_id": sport_id,
            "games_played": games_played,
            "stats": stats_flat,
            "season_averages": averages_flat,
        }
