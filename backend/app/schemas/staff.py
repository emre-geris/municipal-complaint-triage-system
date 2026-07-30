from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator

from app.schemas.types import UtcDateTime


class StaffQueueItemOut(BaseModel):
    """Triage queue row — staff sees the original text (KVKK: masked copies
    are for public surfaces only)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    text: str
    status: str
    analysis_status: str
    category_slug: str | None
    priority_slug: str | None
    department_slug: str | None
    # Related (secondary) categories — informational, staff-editable
    secondary_categories: list[str] = []

    @field_validator("secondary_categories", mode="before")
    @classmethod
    def _default_secondary(cls, v: Any) -> Any:
        return v or []
    ai_confidence: int | None
    is_category_overridden: bool
    moderation_flagged: bool
    # Second-pass judge marked the latest analysis as suspect ("incele" tag)
    ai_needs_review: bool
    address: str | None
    lat: float | None
    lon: float | None
    created_at: UtcDateTime
    # Confirmed duplicate-group size (queue shows one row with "+N bildirim")
    report_count: int = 1
    duplicate_group_id: int | None = None
    # Membership in a not-yet-confirmed group → staff should merge or split
    duplicate_suggested: bool = False


class StaffQueueOut(BaseModel):
    items: list[StaffQueueItemOut]
    total: int


class StaffContactOut(BaseModel):
    """Masked by default; the reveal endpoint returns the real values."""

    name: str
    phone: str | None
    email: str


class ContactRevealOut(BaseModel):
    name: str
    phone: str | None
    email: str


class StaffAIOut(BaseModel):
    # Model output as-is — the complaint carries the effective values, these
    # power the "model önerisi" note when staff overrides the category
    category_slug: str | None
    priority_slug: str | None
    confidence: int | None
    reasoning: str | None
    signals: list[Any]
    # Language the complaint text is in ("tr"/"en"); null on older analyses
    detected_language: str | None
    moderation_flagged: bool
    moderation_reason: str | None
    photo_findings: list[Any]
    # Second-pass judge output (null when the judge didn't run)
    verification_verdict: str | None
    verification_reason: str | None
    model_name: str
    analyzed_at: UtcDateTime


class StaffDuplicateMemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    status: str
    created_at: UtcDateTime


class StaffDuplicateOut(BaseModel):
    group_id: int
    is_confirmed: bool
    members: list[StaffDuplicateMemberOut]


class StaffComplaintDetailOut(StaffQueueItemOut):
    masked_text: str | None
    resolved_at: UtcDateTime | None
    closed_at: UtcDateTime | None
    rejection_reason: str | None
    objection_used: bool
    objection_note: str | None
    objection_at: UtcDateTime | None
    rating: int | None
    contact: StaffContactOut
    ai: StaffAIOut | None
    duplicate: StaffDuplicateOut | None
