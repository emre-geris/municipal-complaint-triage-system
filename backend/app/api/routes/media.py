from fastapi import APIRouter, BackgroundTasks, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.core.i18n import t
from app.core.settings import settings
from app.models import Complaint, MediaFile, UserRole
from app.models.complaint import TERMINAL_STATUSES
from app.schemas.media import MediaFileListOut, MediaFileOut
from app.services import analysis as analysis_service
from app.services import media as media_service

router = APIRouter(tags=["media"])


def _is_staff(user) -> bool:
    return user.role in (UserRole.STAFF.value, UserRole.ADMIN.value)


async def _get_visible_complaint(
    db: DbSession, user: CurrentUser, complaint_id: int
) -> Complaint:
    complaint = await db.get(Complaint, complaint_id)
    if complaint is None or (complaint.user_id != user.id and not _is_staff(user)):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=t("complaint.not_found")
        )
    return complaint


@router.post(
    "/complaints/{complaint_id}/photos",
    response_model=MediaFileListOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_photos(
    complaint_id: int,
    files: list[UploadFile],
    user: CurrentUser,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> MediaFileListOut:
    complaint = await _get_visible_complaint(db, user, complaint_id)
    if complaint.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t("media.owner_only"),
        )
    saved = await media_service.save_photos(db, complaint, files)
    # New photos change the evidence — rerun the analysis with vision findings
    if complaint.status not in TERMINAL_STATUSES:
        analysis_service.queue_analysis(background_tasks, complaint)
        await db.commit()
    return MediaFileListOut(items=[MediaFileOut.model_validate(m) for m in saved])


@router.get("/complaints/{complaint_id}/photos", response_model=MediaFileListOut)
async def list_photos(
    complaint_id: int, user: CurrentUser, db: DbSession
) -> MediaFileListOut:
    complaint = await _get_visible_complaint(db, user, complaint_id)
    files = (
        await db.scalars(
            select(MediaFile)
            .where(MediaFile.complaint_id == complaint.id)
            .order_by(MediaFile.id)
        )
    ).all()
    return MediaFileListOut(items=[MediaFileOut.model_validate(m) for m in files])


@router.get("/media/{media_id}")
async def serve_media(media_id: int, user: CurrentUser, db: DbSession) -> FileResponse:
    media = await db.get(MediaFile, media_id)
    if media is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=t("media.file_not_found")
        )
    # Photos are served only to the complaint owner and staff
    await _get_visible_complaint(db, user, media.complaint_id)
    path = settings.media_root / media.stored_name
    if not path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=t("media.file_not_found")
        )
    return FileResponse(path, media_type=media.content_type, filename=media.original_name)
