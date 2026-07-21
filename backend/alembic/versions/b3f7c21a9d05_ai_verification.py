"""ai verification (second-pass judge)

Revision ID: b3f7c21a9d05
Revises: e57348bce96e
Create Date: 2026-07-22 01:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b3f7c21a9d05'
down_revision: Union[str, Sequence[str], None] = 'e57348bce96e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'complaints',
        sa.Column(
            'ai_needs_review', sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.add_column(
        'ai_analyses', sa.Column('verification_verdict', sa.String(16), nullable=True)
    )
    op.add_column(
        'ai_analyses', sa.Column('verification_reason', sa.Text(), nullable=True)
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('ai_analyses', 'verification_reason')
    op.drop_column('ai_analyses', 'verification_verdict')
    op.drop_column('complaints', 'ai_needs_review')
