"""localizable notifications: message_key + params

Revision ID: d9b2f1a4c7e8
Revises: c4a9e6d21f30
Create Date: 2026-07-30 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd9b2f1a4c7e8'
down_revision: Union[str, Sequence[str], None] = 'c4a9e6d21f30'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('notifications', sa.Column('message_key', sa.String(length=64), nullable=True))
    op.add_column('notifications', sa.Column('params', sa.JSON(), nullable=True))
    # body becomes a legacy/fallback render (localized text now comes from
    # message_key + params rendered per reader locale)
    with op.batch_alter_table('notifications') as batch:
        batch.alter_column('body', existing_type=sa.Text(), nullable=True)


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('notifications') as batch:
        batch.alter_column('body', existing_type=sa.Text(), nullable=False)
    op.drop_column('notifications', 'params')
    op.drop_column('notifications', 'message_key')
