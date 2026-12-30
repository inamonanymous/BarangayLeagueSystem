import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy.engine import make_url

from app import create_app
from app.application.season.policies import SeasonConflictError
from app.application.season.services import SeasonService
from app.config.testing import TestingConfig
from app.extensions import db
from app.infrastructure.database.season_repository import SeasonRepository


def test_concurrent_activation_on_disposable_mysql(monkeypatch, tmp_path):
    database_url = os.environ.get("BLS_DISPOSABLE_MYSQL_URL")
    if not database_url:
        pytest.skip("Set BLS_DISPOSABLE_MYSQL_URL to a migrated disposable database.")
    url = make_url(database_url)
    if not url.drivername.startswith("mysql") or not (url.database or "").startswith("bls_disposable_"):
        pytest.fail("The MySQL test database must be named bls_disposable_*.")
    monkeypatch.setattr(TestingConfig, "SQLALCHEMY_DATABASE_URI", database_url)
    monkeypatch.setattr(TestingConfig, "SESSION_FILE_DIR", str(tmp_path))
    app = create_app("testing")
    barrier = Barrier(2, timeout=15)

    class RacingRepository(SeasonRepository):
        def has_active_season(self, *, exclude_id=None):
            result = super().has_active_season(exclude_id=exclude_id)
            barrier.wait()
            return result

    with app.app_context():
        assert not SeasonRepository().has_active_season()
        service = SeasonService()
        prefix = uuid4().hex
        ids = [
            service.create_season(name=f"{prefix}-{index}", year=2026)["id"]
            for index in range(2)
        ]

    def activate(season_id):
        with app.app_context():
            try:
                SeasonService(repository=RacingRepository()).transition_season(season_id, "REGISTRATION")
                return "activated"
            except SeasonConflictError:
                return "conflict"
            finally:
                db.session.remove()

    with ThreadPoolExecutor(max_workers=2) as executor:
        outcomes = list(executor.map(activate, ids))

    assert sorted(outcomes) == ["activated", "conflict"]
