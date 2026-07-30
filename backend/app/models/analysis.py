from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

ANALYSIS_RESULT_SUCCESS = "success"
ANALYSIS_RESULT_FAILED = "failed"


class AIAnalysis(Base):
    """Append-only record of every LLM analysis run for a complaint."""

    __tablename__ = "ai_analyses"

    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(ForeignKey("complaints.id"), index=True)

    model_name: Mapped[str] = mapped_column(String(128))
    result_status: Mapped[str] = mapped_column(
        String(16), default=ANALYSIS_RESULT_SUCCESS
    )
    error: Mapped[str | None] = mapped_column(Text)

    category_slug: Mapped[str | None] = mapped_column(String(64))
    priority_slug: Mapped[str | None] = mapped_column(String(16))
    department_slug: Mapped[str | None] = mapped_column(String(64))
    # Related categories the complaint also touches (informational only)
    secondary_categories: Mapped[list[Any] | None] = mapped_column(JSON)
    confidence: Mapped[int | None] = mapped_column(Integer)
    reasoning: Mapped[str | None] = mapped_column(Text)
    signals: Mapped[list[Any] | None] = mapped_column(JSON)
    # Language the complaint text is written in ("tr"/"en") — gates the
    # translate affordance in the UI (same language → no translate button)
    detected_language: Mapped[str | None] = mapped_column(String(2))

    # PII masking output
    masked_text: Mapped[str | None] = mapped_column(Text)
    pii_spans: Mapped[list[Any] | None] = mapped_column(JSON)

    # Moderation output
    moderation_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    moderation_reason: Mapped[str | None] = mapped_column(Text)

    # Vision model findings for uploaded photos
    photo_findings: Mapped[list[Any] | None] = mapped_column(JSON)

    # Second-pass judge output (only for high-stakes results; null otherwise)
    verification_verdict: Mapped[str | None] = mapped_column(String(16))
    verification_reason: Mapped[str | None] = mapped_column(Text)

    duration_ms: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    complaint: Mapped["Complaint"] = relationship(back_populates="analyses")


from app.models.complaint import Complaint  # noqa: E402
