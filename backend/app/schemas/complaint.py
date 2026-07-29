from pydantic import BaseModel, ConfigDict, field_validator

from app.core.i18n import t
from app.schemas.types import UtcDateTime


class ComplaintCreate(BaseModel):
    text: str
    lat: float | None = None
    lon: float | None = None
    address: str | None = None
    # Resubmit despite the same-user near-duplicate warning
    force: bool = False

    @field_validator("text")
    @classmethod
    def text_min_length(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError(t("complaint.text_too_short"))
        return v.strip()


class RatingRequest(BaseModel):
    rating: int

    @field_validator("rating")
    @classmethod
    def rating_in_range(cls, v: int) -> int:
        if not 1 <= v <= 5:
            raise ValueError(t("complaint.rating_range"))
        return v


class ObjectionRequest(BaseModel):
    note: str

    @field_validator("note")
    @classmethod
    def note_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError(t("complaint.objection_note_required"))
        return v.strip()


class ComplaintOut(BaseModel):
    """Owner-facing complaint view."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    text: str
    status: str
    category_slug: str | None
    priority_slug: str | None
    department_slug: str | None
    ai_confidence: int | None
    analysis_status: str
    lat: float | None
    lon: float | None
    address: str | None
    created_at: UtcDateTime
    resolved_at: UtcDateTime | None
    closed_at: UtcDateTime | None
    rejection_reason: str | None
    objection_used: bool
    rating: int | None
    # "Bu sorunu N vatandaş bildirdi" — confirmed duplicate-group size
    report_count: int = 1
    # End of the citizen objection window (settings.objection_window_days
    # after resolution) — the frontend can't derive it from env config
    objection_deadline: UtcDateTime | None = None


class ComplaintListOut(BaseModel):
    items: list[ComplaintOut]
