from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ComplaintEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_type: str
    payload: dict[str, Any] | None
    created_at: datetime


class ComplaintEventListOut(BaseModel):
    items: list[ComplaintEventOut]
