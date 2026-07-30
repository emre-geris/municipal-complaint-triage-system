from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Translation(Base):
    """On-demand LLM translation cache for free-text content (complaint bodies,
    AI reasoning). Keyed by the source text's SHA-256 + target language so an
    identical text is translated once per language, not per view."""

    __tablename__ = "translations"
    __table_args__ = (
        UniqueConstraint("content_hash", "target_lang", name="uq_translation_hash_lang"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    content_hash: Mapped[str] = mapped_column(String(64), index=True)
    target_lang: Mapped[str] = mapped_column(String(2))
    translated_text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
