import pytest

from app import create_app
from app.domain.models.roles import Role
from app.domain.models.users import User
from app.extensions import db


@pytest.fixture()
def app():
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        db.session.add(Role(name="Administrator", description="System administrator"))
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


def test_create_first_admin_and_refuse_second(app):
    runner = app.test_cli_runner()
    result = runner.invoke(args=["create-first-admin"], input="first-admin\npassword123\npassword123\n")
    assert result.exit_code == 0, result.output
    user = User.query.filter_by(username="first-admin").one()
    assert user.verify_password("password123")
    assert user.role == "Administrator"

    result = runner.invoke(args=["create-first-admin"], input="second-admin\npassword123\npassword123\n")
    assert result.exit_code != 0
    assert "already exists" in result.output
    assert User.query.count() == 1


def test_create_first_admin_rejects_invalid_password(app):
    result = app.test_cli_runner().invoke(
        args=["create-first-admin"], input="first-admin\nshort\nshort\n"
    )
    assert result.exit_code != 0
    assert "Password must be" in result.output
    assert User.query.count() == 0
