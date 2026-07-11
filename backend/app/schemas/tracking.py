from datetime import datetime

from pydantic import BaseModel


class TrackingStep(BaseModel):
    status: str
    at: datetime


class TrackingOut(BaseModel):
    """Public track-by-reference view — masked text only, no PII."""

    reference: str
    status: str
    created_at: datetime
    masked_text: str | None
    category_slug: str | None
    department_slug: str | None
    steps: list[TrackingStep]
