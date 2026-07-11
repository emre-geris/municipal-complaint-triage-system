from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.api.deps import DbSession, StaffUser
from app.models import Complaint
from app.schemas.complaint import ComplaintOut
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
