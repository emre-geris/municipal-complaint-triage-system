from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

# Complaint lifecycle status slugs (see shared/domain.json statuses)
STATUS_ALINDI = "alindi"
STATUS_ISLEMDE = "islemde"
STATUS_COZULDU = "cozuldu"
STATUS_KAPATILDI = "kapatildi"
STATUS_REDDEDILDI = "reddedildi"
TERMINAL_STATUSES = {STATUS_KAPATILDI, STATUS_REDDEDILDI}

# AI pipeline state for a complaint (not a lifecycle status)
ANALYSIS_PENDING = "pending"
ANALYSIS_PROCESSING = "processing"
ANALYSIS_COMPLETED = "completed"
ANALYSIS_FAILED = "failed"


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[int] = mapped_column(primary_key=True)
    reference: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)

    text: Mapped[str] = mapped_column(Text)
    masked_text: Mapped[str | None] = mapped_column(Text)

    status: Mapped[str] = mapped_column(String(16), default=STATUS_ALINDI, index=True)

    # Effective classification, denormalized from the latest accepted analysis;
    # is_category_overridden guards staff decisions from LLM overwrite.
    category_slug: Mapped[str | None] = mapped_column(String(64), index=True)
    priority_slug: Mapped[str | None] = mapped_column(String(16), index=True)
    department_slug: Mapped[str | None] = mapped_column(String(64))
    # Related (secondary) categories — informational, staff-editable; never
    # affects routing or priority. Governed by is_category_overridden (a staff
    # curated categorization is not overwritten by a later reanalysis).
    secondary_categories: Mapped[list[Any] | None] = mapped_column(JSON)
    is_category_overridden: Mapped[bool] = mapped_column(Boolean, default=False)
    ai_confidence: Mapped[int | None] = mapped_column(Integer)

    analysis_status: Mapped[str] = mapped_column(
        String(16), default=ANALYSIS_PENDING, index=True
    )

    # Location (picked on the form map)
    lat: Mapped[float | None] = mapped_column(Float)
    lon: Mapped[float | None] = mapped_column(Float)
    address: Mapped[str | None] = mapped_column(String(512))

    # Moderation (AI flags, a human decides)
    moderation_flagged: Mapped[bool] = mapped_column(Boolean, default=False)

    # Second-pass judge marked the latest analysis as suspect; cleared by
    # staff actions (override/status) and refreshed on every reanalysis
    ai_needs_review: Mapped[bool] = mapped_column(Boolean, default=False)

    # Citizen satisfaction (1-5 stars, one-shot, after resolution)
    rating: Mapped[int | None] = mapped_column(Integer)

    # Resolution / objection window / terminal states
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    rejection_reason: Mapped[str | None] = mapped_column(Text)
    objection_used: Mapped[bool] = mapped_column(Boolean, default=False)
    objection_note: Mapped[str | None] = mapped_column(Text)
    objection_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    duplicate_group_id: Mapped[int | None] = mapped_column(
        ForeignKey("duplicate_groups.id"), index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    user: Mapped["User"] = relationship()
    duplicate_group: Mapped["DuplicateGroup | None"] = relationship(
        back_populates="complaints"
    )
    media_files: Mapped[list["MediaFile"]] = relationship(
        back_populates="complaint", order_by="MediaFile.id"
    )
    events: Mapped[list["ComplaintEvent"]] = relationship(
        back_populates="complaint", order_by="ComplaintEvent.created_at"
    )
    analyses: Mapped[list["AIAnalysis"]] = relationship(
        back_populates="complaint", order_by="AIAnalysis.created_at"
    )


class DuplicateGroup(Base):
    __tablename__ = "duplicate_groups"

    id: Mapped[int] = mapped_column(primary_key=True)
    is_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    complaints: Mapped[list["Complaint"]] = relationship(
        back_populates="duplicate_group"
    )


class ReferenceCounter(Base):
    """Per-year counter backing the ŞKT-YYYY-NNNN reference sequence."""

    __tablename__ = "reference_counters"

    year: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    counter: Mapped[int] = mapped_column(Integer, default=0)


from app.models.analysis import AIAnalysis  # noqa: E402
from app.models.event import ComplaintEvent  # noqa: E402
from app.models.media import MediaFile  # noqa: E402
from app.models.user import User  # noqa: E402
