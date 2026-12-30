from datetime import date
import importlib.util
from pathlib import Path

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import IntegrityError

from app import create_app
from app.application.season.policies import SeasonConflictError
from app.application.season.services import SeasonService
from app.domain.models.seasons import Season
from app.extensions import db


@pytest.fixture()
def season_service():
    app = create_app("testing")
    with app.app_context():
        db.drop_all()
        db.create_all()
        yield SeasonService()
        db.session.remove()
        db.drop_all()


def create_season(service, *, name="Summer League 2026"):
    return service.create_season(
        name=name,
        year=2026,
        registration_start_date=date(2026, 4, 1),
        registration_end_date=date(2026, 4, 30),
        start_date=date(2026, 5, 1),
        end_date=date(2026, 8, 31),
    )


def test_create_season_persists_all_fields(season_service):
    season = create_season(season_service)

    assert season["id"] is not None
    assert season == db.session.get(Season, season["id"]).to_dict()
    assert season["name"] == "Summer League 2026"
    assert season["year"] == 2026
    assert season["registration_start_date"] == "2026-04-01"
    assert season["registration_end_date"] == "2026-04-30"
    assert season["start_date"] == "2026-05-01"
    assert season["end_date"] == "2026-08-31"
    assert season["season_status"] == "PLANNING"


def test_season_name_supports_documented_150_character_limit(season_service):
    name = "S" * 150

    season = create_season(season_service, name=name)

    assert season["name"] == name


def test_list_seasons_includes_history_ordered_by_year(season_service):
    old_season = create_season(season_service, name="Old League")
    season_service.transition_season(old_season["id"], "REGISTRATION")
    season_service.transition_season(old_season["id"], "ONGOING")
    season_service.transition_season(old_season["id"], "COMPLETED")
    create_season(season_service, name="Current League")

    seasons = season_service.list_seasons()

    assert [season["name"] for season in seasons] == ["Current League", "Old League"]


def test_only_one_active_season_can_be_created(season_service):
    active_season = create_season(season_service, name="Active League")
    season_service.transition_season(active_season["id"], "REGISTRATION")
    second_season = create_season(season_service, name="Second Active League")

    with pytest.raises(ValueError, match="Another season is already active"):
        season_service.transition_season(second_season["id"], "REGISTRATION")


def test_database_rejects_multiple_active_seasons(season_service):
    first = create_season(season_service, name="First League")
    second = create_season(season_service, name="Second League")
    db.session.get(Season, first["id"]).season_status = "REGISTRATION"
    db.session.commit()
    db.session.get(Season, second["id"]).season_status = "ONGOING"

    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()
    assert db.session.get(Season, second["id"]).season_status == "PLANNING"


def test_active_season_migration_rejects_conflicts_before_schema_changes():
    path = Path(__file__).parents[1] / "migrations" / "versions" / "e91a4b67c203_enforce_one_active_season.py"
    spec = importlib.util.spec_from_file_location("active_season_migration", path)
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    engine = create_engine("sqlite://")
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE seasons (id INTEGER PRIMARY KEY, season_status VARCHAR(20))"))
        connection.execute(text("INSERT INTO seasons VALUES (1, 'REGISTRATION'), (2, 'ONGOING')"))
        with Operations.context(MigrationContext.configure(connection)):
            with pytest.raises(RuntimeError, match="multiple active seasons"):
                migration.upgrade()
            assert "active_season_key" not in {column["name"] for column in inspect(connection).get_columns("seasons")}
            connection.execute(text("UPDATE seasons SET season_status = 'COMPLETED' WHERE id = 2"))
            migration.upgrade()
            with pytest.raises(IntegrityError):
                connection.execute(text("UPDATE seasons SET season_status = 'ONGOING' WHERE id = 2"))
            migration.downgrade()
        assert "active_season_key" not in {column["name"] for column in inspect(connection).get_columns("seasons")}
    engine.dispose()


def test_completed_season_does_not_block_a_new_active_season(season_service):
    previous_season = create_season(season_service, name="Previous League")
    season_service.transition_season(previous_season["id"], "REGISTRATION")
    season_service.transition_season(previous_season["id"], "ONGOING")
    season_service.transition_season(previous_season["id"], "COMPLETED")

    new_season = create_season(season_service, name="Next League")
    updated = season_service.transition_season(new_season["id"], "REGISTRATION")

    assert updated["season_status"] == "REGISTRATION"
    assert Season.query.count() == 2


def test_duplicate_name_is_rejected(season_service):
    create_season(season_service)

    with pytest.raises(ValueError, match="already exists"):
        create_season(season_service)


def test_registration_window_must_be_ordered(season_service):
    with pytest.raises(ValueError, match="Registration start date"):
        season_service.create_season(
            name="Invalid Dates",
            year=2026,
            registration_start_date=date(2026, 5, 1),
            registration_end_date=date(2026, 4, 30),
        )


def test_registration_dates_may_be_omitted_together(season_service):
    season = season_service.create_season(name="No Registration Window", year=2026)

    assert season["registration_start_date"] is None
    assert season["registration_end_date"] is None


def test_status_transition_must_follow_lifecycle(season_service):
    season = create_season(season_service)

    with pytest.raises(ValueError, match="cannot transition from PLANNING to ONGOING"):
        season_service.transition_season(season["id"], "ONGOING")


@pytest.mark.parametrize("operation", ["create", "transition", "voter_rule"])
def test_season_write_rolls_back_on_commit_failure(season_service, monkeypatch, operation):
    existing = create_season(season_service)

    def fail_commit():
        raise IntegrityError("commit", {}, Exception("injected failure"))

    with monkeypatch.context() as patch:
        patch.setattr(db.session, "commit", fail_commit)
        expected = IntegrityError if operation == "voter_rule" else SeasonConflictError
        with pytest.raises(expected):
            if operation == "create":
                create_season(season_service, name="Second League")
            elif operation == "transition":
                season_service.transition_season(existing["id"], "REGISTRATION")
            else:
                season_service.update_voter_rule(existing["id"], True)

    season = db.session.get(Season, existing["id"])
    assert Season.query.count() == 1
    assert season.season_status == "PLANNING"
    assert season.voter_required is False


def test_voter_readiness_blocks_ongoing_before_roster_check(season_service, monkeypatch):
    season = season_service.create_season(name="Strict league", year=2026, voter_required=True)
    season_service.transition_season(season["id"], "REGISTRATION")
    monkeypatch.setattr(season_service.repository, "count_unverified_adults", lambda *args: 2)

    def unexpected_roster_check(*args):
        raise AssertionError("Roster readiness should not be queried after voter validation fails.")

    monkeypatch.setattr(season_service.repository, "list_teams_below_minimum_roster_size", unexpected_roster_check)
    with pytest.raises(SeasonConflictError, match=r"2 adult player\(s\) need voter verification"):
        season_service.transition_season(season["id"], "ONGOING")

    assert db.session.get(Season, season["id"]).season_status == "REGISTRATION"