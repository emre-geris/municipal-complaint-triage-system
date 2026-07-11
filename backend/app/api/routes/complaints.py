import logging

from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.core import ollama_lifecycle
from app.models import Complaint, ComplaintEvent, UserRole
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintListOut,
    ComplaintOut,
    ObjectionRequest,
)
from app.schemas.event import ComplaintEventListOut, ComplaintEventOut
from app.services import analysis as analysis_service
from app.services import complaint as complaint_service
from app.services import dedup

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/complaints", tags=["complaints"])


async def _get_owned_complaint(
    db: DbSession, user: CurrentUser, complaint_id: int
) -> Complaint:
    complaint = await db.get(Complaint, complaint_id)
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Şikayet bulunamadı."
        )
    is_staff = user.role in (UserRole.STAFF.value, UserRole.ADMIN.value)
    if complaint.user_id != user.id and not is_staff:
        # Complaints are private: don't reveal existence to other citizens
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Şikayet bulunamadı."
        )
    return complaint


async def _to_out(db: DbSession, complaint: Complaint) -> ComplaintOut:
    out = ComplaintOut.model_validate(complaint)
    out.report_count = await complaint_service.report_count(db, complaint)
    return out


@router.post("", response_model=ComplaintOut, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    body: ComplaintCreate,
    user: CurrentUser,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> ComplaintOut:
    if not body.force and ollama_lifecycle.current_status.ok:
        try:
            duplicate = await dedup.find_same_user_duplicate(db, user.id, body.text)
        except Exception:  # duplicate warning must never block submission
            logger.exception("same-user duplicate check failed")
            duplicate = None
        if duplicate is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Bu şikayeti zaten ilettiniz ({duplicate.reference}). "
                    "Yine de göndermek istiyorsanız onaylayın."
                ),
            )
    complaint = await complaint_service.create_complaint(db, user, body)
    analysis_service.queue_analysis(background_tasks, complaint)
    await db.commit()
    return ComplaintOut.model_validate(complaint)


@router.get("/my", response_model=ComplaintListOut)
async def my_complaints(user: CurrentUser, db: DbSession) -> ComplaintListOut:
    complaints = (
        await db.scalars(
            select(Complaint)
            .where(Complaint.user_id == user.id)
            .order_by(Complaint.created_at.desc())
        )
    ).all()
    return ComplaintListOut(items=[await _to_out(db, c) for c in complaints])


@router.get("/{complaint_id}", response_model=ComplaintOut)
async def get_complaint(
    complaint_id: int, user: CurrentUser, db: DbSession
) -> ComplaintOut:
    complaint = await _get_owned_complaint(db, user, complaint_id)
    return await _to_out(db, complaint)


@router.get("/{complaint_id}/events", response_model=ComplaintEventListOut)
async def complaint_events(
    complaint_id: int, user: CurrentUser, db: DbSession
) -> ComplaintEventListOut:
    complaint = await _get_owned_complaint(db, user, complaint_id)
    events = (
        await db.scalars(
            select(ComplaintEvent)
            .where(ComplaintEvent.complaint_id == complaint.id)
            .order_by(ComplaintEvent.created_at)
        )
    ).all()
    return ComplaintEventListOut(
        items=[ComplaintEventOut.model_validate(e) for e in events]
    )


@router.post("/{complaint_id}/objection", response_model=ComplaintOut)
async def submit_objection(
    complaint_id: int, body: ObjectionRequest, user: CurrentUser, db: DbSession
) -> ComplaintOut:
    complaint = await _get_owned_complaint(db, user, complaint_id)
    if complaint.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="İtiraz yalnızca şikayet sahibi tarafından yapılabilir.",
        )
    complaint = await complaint_service.submit_objection(db, user, complaint, body.note)
    return await _to_out(db, complaint)
