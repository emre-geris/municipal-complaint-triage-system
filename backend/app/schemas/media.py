from pydantic import BaseModel, ConfigDict

from app.schemas.types import UtcDateTime


class MediaFileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    original_name: str
    content_type: str
    size_bytes: int
    created_at: UtcDateTime


class MediaFileListOut(BaseModel):
    items: list[MediaFileOut]
