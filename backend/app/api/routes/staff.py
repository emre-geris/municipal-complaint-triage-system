from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from pydantic import BaseModel

from app.api.deps import DbSession, StaffUser
from app.models import Complaint, ComplaintEvent
from app.models.complaint import TERMINAL_STATUSES
from app.models.event import EVENT_REANALYSIS
from app.schemas.complaint import ComplaintOut
from app.services import analysis as analysis_service
from app.services import status as status_service

router = APIRouter(prefix="/staff", tags=["staff"])


class StatusUpdateRequest(BaseModel):
    status: str
    note: str | None = None
    rejection_reason: str | None = None


async def _get_complaint(db: DbSession, complaint_id: int) -> Complaint:
    complaint = await db.get(Complaint, complaint_id)
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Şikayet bulunamadı."
        )
    return complaint


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintOut)
async def update_complaint_status(
    complaint_id: int, body: StatusUpdateRequest, staff: StaffUser, db: DbSession
) -> ComplaintOut:
    complaint = await _get_complaint(db, complaint_id)
    complaint = await status_service.update_status(
        db, staff, complaint, body.status, body.note, body.rejection_reason
    )
    return ComplaintOut.model_validate(complaint)


@router.post(
    "/complaints/{complaint_id}/reanalyze",
    response_model=ComplaintOut,
    status_code=status.HTTP_202_ACCEPTED,
)
async def reanalyze_complaint(
    complaint_id: int, staff: StaffUser, db: DbSession, background_tasks: BackgroundTasks
) -> ComplaintOut:
    complaint = await _get_complaint(db, complaint_id)
    if complaint.status in TERMINAL_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Kapatılmış veya reddedilmiş şikayet yeniden analiz edilemez.",
        )
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=staff.id,
            event_type=EVENT_REANALYSIS,
        )
    )
    analysis_service.queue_analysis(background_tasks, complaint)
    await db.commit()
    await db.refresh(complaint)
    return ComplaintOut.model_validate(complaint)
