from typing import Any

from pydantic import BaseModel, ConfigDict

from app.schemas.types import UtcDateTime


class ComplaintEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_type: str
    payload: dict[str, Any] | None
    created_at: UtcDateTime


class ComplaintEventListOut(BaseModel):
    items: list[ComplaintEventOut]
