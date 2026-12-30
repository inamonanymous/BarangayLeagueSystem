"""Disposable browser-test API: never connects to the configured development database."""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app import create_app
from app.config.testing import TestingConfig
from app.domain.models.games import ScheduleLock
from app.domain.models.roles import Role
from app.domain.models.users import User
from app.extensions import db


with tempfile.TemporaryDirectory(prefix="bls-e2e-sessions-") as sessions:
    TestingConfig.SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    TestingConfig.SESSION_FILE_DIR = sessions
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        db.session.add(ScheduleLock(id=1))
        for role_name, username in (
            ("Administrator", "e2e_admin"),
            ("Encoder", "e2e_encoder"),
            ("Viewer", "e2e_viewer"),
        ):
            role = Role(name=role_name, description="Browser test role")
            db.session.add(role)
            db.session.flush()
            user = User(username=username, role_id=role.id, is_active=True)
            user.set_password("e2e-password-123")
            db.session.add(user)
        db.session.commit()
    app.run(host="127.0.0.1", port=55031, use_reloader=False, threaded=True)
