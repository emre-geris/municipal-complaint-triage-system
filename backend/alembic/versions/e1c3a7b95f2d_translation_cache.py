"""on-demand translation cache

Revision ID: e1c3a7b95f2d
Revises: d9b2f1a4c7e8
Create Date: 2026-07-30 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e1c3a7b95f2d'
down_revision: Union[str, Sequence[str], None] = 'd9b2f1a4c7e8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'translations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('content_hash', sa.String(length=64), nullable=False),
        sa.Column('target_lang', sa.String(length=2), nullable=False),
        sa.Column('translated_text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('content_hash', 'target_lang', name='uq_translation_hash_lang'),
    )
    op.create_index(
        op.f('ix_translations_content_hash'), 'translations', ['content_hash'], unique=False
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_translations_content_hash'), table_name='translations')
    op.drop_table('translations')
