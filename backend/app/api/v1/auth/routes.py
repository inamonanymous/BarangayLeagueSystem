from flask import Blueprint, current_app, request, session

from app.application.auth.services import AuthService
from app.application.common.responses.api_response import error_response, success_response

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True)
    data = data if isinstance(data, dict) else {}
    username = data.get("username", "")
    password = data.get("password", "")
    if not isinstance(username, str) or not isinstance(password, str):
        return error_response("Username and password must be text.", status_code=400)
    service = AuthService()
    try:
        user = service.login(username, password)
    except ValueError as exc:
        return error_response(str(exc), status_code=401)

    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session["role"] = user["role"]
    # A new session ID prevents reuse of one planted before login.
    current_app.session_interface.regenerate(session)
    return success_response(message="Login successful.", data=user)


@auth_bp.post("/logout")
def logout():
    session.clear()
    return success_response(message="Logout successful.")


@auth_bp.get("/me")
def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return error_response("Authentication required.", status_code=401)

    user = AuthService().get_current_user(user_id)
    if user is None:
        return error_response("Authentication required.", status_code=401)

    return success_response(message="User retrieved.", data=user)
