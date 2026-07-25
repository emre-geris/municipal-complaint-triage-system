from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

EVENT_CREATED = "created"
EVENT_STATUS_CHANGE = "status_change"
EVENT_CATEGORY_OVERRIDE = "category_override"
EVENT_SECONDARY_EDIT = "secondary_categories_edit"
EVENT_KVKK_REVEAL = "kvkk_reveal"
EVENT_REANALYSIS = "reanalysis"
EVENT_OBJECTION = "objection"
EVENT_MODERATION_DECISION = "moderation_decision"
EVENT_DUPLICATE_GROUPED = "duplicate_grouped"
EVENT_RATED = "rated"


class ComplaintEvent(Base):
    """Single lean audit stream: status changes, overrides, KVKK reveals, reanalyses."""

    __tablename__ = "complaint_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(ForeignKey("complaints.id"), index=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    event_type: Mapped[str] = mapped_column(String(32), index=True)
    payload: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    complaint: Mapped["Complaint"] = relationship(back_populates="events")


from app.models.complaint import Complaint  # noqa: E402
