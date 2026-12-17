import pytest

from app import create_app
from app.domain.models.roles import Role
from app.domain.models.users import User
from app.extensions import db


@pytest.fixture()
def client():
    app = create_app("testing")
    app.config.update(
        TESTING=True,
        SECRET_KEY="test-secret",
    )

    with app.app_context():
        db.drop_all()
        db.create_all()
        role = Role(name="Administrator", description="System administrator")
        db.session.add(role)
        db.session.flush()
        user = User(username="admin", is_active=True)
        user.role_id = role.id
        user.set_password("admin123")
        db.session.add(user)
        db.session.commit()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def test_login_and_current_user_flow(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin", "password": "admin123"},
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["message"] == "Login successful."
    assert body["data"] == {
        "id": User.query.filter_by(username="admin").one().id,
        "username": "admin",
        "role": "Administrator",
        "is_active": True,
    }
    with client.session_transaction() as session:
        assert session["user_id"] == body["data"]["id"]
        assert session["username"] == "admin"
        assert session["role"] == "Administrator"

    me_response = client.get("/api/v1/auth/me")
    assert me_response.status_code == 200
    me_body = me_response.get_json()
    assert me_body["data"] == body["data"]


@pytest.mark.parametrize("username,password", [("missing", "admin123"), ("admin", "incorrect")])
def test_login_rejects_invalid_credentials(client, username, password):
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
    )

    assert response.status_code == 401
    assert response.get_json()["message"] == "Invalid credentials"
    assert client.get("/api/v1/auth/me").status_code == 401


def test_inactive_account_is_rejected_after_password_validation(client):
    user = User.query.filter_by(username="admin").one()
    user.is_active = False
    db.session.commit()

    wrong_password = client.post(
        "/api/v1/auth/login", json={"username": "admin", "password": "incorrect"},
    )
    correct_password = client.post(
        "/api/v1/auth/login", json={"username": "admin", "password": "admin123"},
    )

    assert wrong_password.status_code == 401
    assert wrong_password.get_json()["message"] == "Invalid credentials"
    assert correct_password.status_code == 401
    assert correct_password.get_json()["message"] == "Account is inactive"


def test_deactivated_user_loses_existing_session_access(client):
    client.post("/api/v1/auth/login", json={"username": "admin", "password": "admin123"})
    user = User.query.filter_by(username="admin").one()
    user.is_active = False
    db.session.commit()

    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.post(
        "/api/v1/users/",
        json={"username": "viewer1", "password": "viewer-pass-123", "role": "Viewer"},
    ).status_code == 401


def test_authorization_uses_current_role_instead_of_session_role(client):
    client.post("/api/v1/auth/login", json={"username": "admin", "password": "admin123"})
    encoder_role = Role(name="Encoder", description="Game encoder")
    db.session.add(encoder_role)
    db.session.flush()
    User.query.filter_by(username="admin").one().role_id = encoder_role.id
    db.session.commit()

    assert client.get("/api/v1/auth/me").get_json()["data"]["role"] == "Encoder"
    assert client.post(
        "/api/v1/users/",
        json={"username": "viewer1", "password": "viewer-pass-123", "role": "Viewer"},
    ).status_code == 403


def test_logout_clears_session(client):
    client.post(
        "/api/v1/auth/login",
        json={"username": "admin", "password": "admin123"},
    )

    response = client.post("/api/v1/auth/logout")
    assert response.status_code == 200

    me_response = client.get("/api/v1/auth/me")
    assert me_response.status_code == 401
