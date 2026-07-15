from pydantic import BaseModel

from app.schemas.types import UtcDateTime


class TrackingStep(BaseModel):
    status: str
    at: UtcDateTime


class TrackingOut(BaseModel):
    """Public track-by-reference view — masked text only, no PII."""

    reference: str
    status: str
    created_at: UtcDateTime
    masked_text: str | None
    category_slug: str | None
    department_slug: str | None
    steps: list[TrackingStep]
