"""detected complaint language on ai_analyses

Revision ID: f2d4b8e6a1c9
Revises: e1c3a7b95f2d
Create Date: 2026-07-30 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f2d4b8e6a1c9'
down_revision: Union[str, Sequence[str], None] = 'e1c3a7b95f2d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'ai_analyses', sa.Column('detected_language', sa.String(length=2), nullable=True)
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('ai_analyses', 'detected_language')
