from pydantic import BaseModel, ConfigDict

from app.schemas.types import UtcDateTime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: int | None
    type: str
    body: str
    is_read: bool
    created_at: UtcDateTime


class NotificationListOut(BaseModel):
    items: list[NotificationOut]
    unread_count: int
