"""Photo upload storage under settings.media_root and validation rules."""

import uuid

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.models import Complaint, MediaFile

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

_CHUNK_SIZE = 1024 * 1024


async def _photo_count(db: AsyncSession, complaint_id: int) -> int:
    count = await db.scalar(
        select(func.count())
        .select_from(MediaFile)
        .where(MediaFile.complaint_id == complaint_id)
    )
    return count or 0


async def save_photos(
    db: AsyncSession, complaint: Complaint, files: list[UploadFile]
) -> list[MediaFile]:
    existing = await _photo_count(db, complaint.id)
    if existing + len(files) > settings.media_max_files:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"En fazla {settings.media_max_files} fotoğraf yükleyebilirsiniz.",
        )

    settings.media_root.mkdir(parents=True, exist_ok=True)
    max_bytes = settings.media_max_size_mb * 1024 * 1024
    saved: list[MediaFile] = []
    for file in files:
        extension = ALLOWED_CONTENT_TYPES.get(file.content_type or "")
        if extension is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Yalnızca JPEG, PNG veya WebP görselleri yükleyebilirsiniz.",
            )
        stored_name = f"{uuid.uuid4().hex}{extension}"
        target = settings.media_root / stored_name
        size = 0
        with target.open("wb") as out:
            while chunk := await file.read(_CHUNK_SIZE):
                size += len(chunk)
                if size > max_bytes:
                    out.close()
                    target.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                        detail=(
                            f"Fotoğraf boyutu en fazla {settings.media_max_size_mb} MB olabilir."
                        ),
                    )
                out.write(chunk)
        media = MediaFile(
            complaint_id=complaint.id,
            stored_name=stored_name,
            original_name=file.filename or stored_name,
            content_type=file.content_type or "application/octet-stream",
            size_bytes=size,
        )
        db.add(media)
        saved.append(media)
    await db.commit()
    for media in saved:
        await db.refresh(media)
    return saved
