"""Enforce at most one active season.

Revision ID: e91a4b67c203
Revises: d4d165b2ce6a
"""
from alembic import op
import sqlalchemy as sa


revision = "e91a4b67c203"
down_revision = "d4d165b2ce6a"
branch_labels = None
depends_on = None


def upgrade():
    connection = op.get_bind()
    active_count = connection.execute(sa.text(
        "SELECT COUNT(*) FROM seasons WHERE season_status IN ('REGISTRATION', 'ONGOING')"
    )).scalar_one()
    if active_count > 1:
        raise RuntimeError("Resolve multiple active seasons before applying this migration.")

    op.add_column(
        "seasons",
        sa.Column(
            "active_season_key",
            sa.Integer(),
            sa.Computed(
                "CASE WHEN season_status IN ('REGISTRATION', 'ONGOING') THEN 1 ELSE NULL END",
                persisted=False,
            ),
        ),
    )
    op.create_index("ix_seasons_active_season_key", "seasons", ["active_season_key"], unique=True)


def downgrade():
    op.drop_index("ix_seasons_active_season_key", table_name="seasons")
    op.drop_column("seasons", "active_season_key")
