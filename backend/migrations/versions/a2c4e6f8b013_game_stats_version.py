"""add game statistics version

Revision ID: a2c4e6f8b013
Revises: e91a4b67c203
"""

from alembic import op
import sqlalchemy as sa


revision = "a2c4e6f8b013"
down_revision = "e91a4b67c203"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("games", sa.Column("stats_version", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.drop_column("stats_version")
