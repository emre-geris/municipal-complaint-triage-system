"""related (secondary) categories

Revision ID: c4a9e6d21f30
Revises: b3f7c21a9d05
Create Date: 2026-07-25 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c4a9e6d21f30'
down_revision: Union[str, Sequence[str], None] = 'b3f7c21a9d05'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'complaints', sa.Column('secondary_categories', sa.JSON(), nullable=True)
    )
    op.add_column(
        'ai_analyses', sa.Column('secondary_categories', sa.JSON(), nullable=True)
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('ai_analyses', 'secondary_categories')
    op.drop_column('complaints', 'secondary_categories')
