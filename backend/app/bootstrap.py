import click
from flask_migrate import upgrade
from sqlalchemy import Boolean, Column, DateTime, Integer, MetaData, String, Table, inspect, text

from app.application.users.policies import UserPolicy
from app.application.users.services import UserService
from app.domain.models.roles import Role
from app.domain.models.users import User
from app.extensions import db


@click.command("init-empty-db")
def init_empty_db() -> None:
    """Initialize an empty MySQL database with the existing migration chain."""
    engine = db.engine
    inspector = inspect(engine)
    if engine.dialect.name != "mysql":
        raise click.ClickException("Fresh initialization currently supports MySQL only.")
    if inspector.get_table_names() or inspector.get_view_names():
        raise click.ClickException("The configured database must be empty.")

    metadata = MetaData()
    Table(
        "users", metadata,
        Column("id", Integer, primary_key=True),
        Column("username", String(100), nullable=False, unique=True),
        Column("password_hash", String(255), nullable=False),
        Column("is_active", Boolean, nullable=False, server_default=text("1")),
        Column("created_at", DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")),
        Column("updated_at", DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")),
    ).create(engine)
    upgrade()
    click.echo("Database initialized. Run create-first-admin next.")


@click.command("create-first-admin")
def create_first_admin() -> None:
    """Create the initial Administrator without exposing the password."""
    username = click.prompt("Administrator username")
    password = click.prompt("Password", hide_input=True, confirmation_prompt=True)
    policy = UserPolicy()
    try:
        username = policy.normalize_username(username)
        policy.validate_password(password)
    except ValueError as exc:
        raise click.ClickException(str(exc)) from exc

    role = Role.query.filter_by(name="Administrator").with_for_update().first()
    if role is None:
        raise click.ClickException("Administrator role is missing; apply the database migrations.")
    if User.query.filter_by(role_id=role.id).with_for_update().first() is not None:
        raise click.ClickException("An Administrator already exists; bootstrap is not allowed.")
    try:
        UserService().create_user(username, password, "Administrator")
    except ValueError as exc:
        raise click.ClickException(str(exc)) from exc
    click.echo("First Administrator created.")
