from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select

from app.api.deps import DbSession, StaffUser
from app.core.pii import mask_email, mask_name, mask_phone
from app.core.taxonomy import priority_order
from app.models import Complaint, ComplaintEvent, DuplicateGroup, User
from app.models.analysis import ANALYSIS_RESULT_SUCCESS, AIAnalysis
from app.models.complaint import TERMINAL_STATUSES
from app.models.event import EVENT_REANALYSIS
from app.schemas.complaint import ComplaintOut
from app.schemas.staff import (
    StaffAIOut,
    StaffComplaintDetailOut,
    StaffContactOut,
    StaffDuplicateMemberOut,
    StaffDuplicateOut,
    StaffQueueItemOut,
    StaffQueueOut,
)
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


async def _group_maps(
    db: DbSession, complaints: list[Complaint]
) -> tuple[dict[int, int], dict[int, bool]]:
    """Duplicate-group id → member count / is_confirmed, in two queries."""
    group_ids = {c.duplicate_group_id for c in complaints if c.duplicate_group_id}
    if not group_ids:
        return {}, {}
    size_rows = await db.execute(
        select(Complaint.duplicate_group_id, func.count())
        .where(Complaint.duplicate_group_id.in_(group_ids))
        .group_by(Complaint.duplicate_group_id)
    )
    sizes = {group_id: count for group_id, count in size_rows}
    groups = (
        await db.scalars(
            select(DuplicateGroup).where(DuplicateGroup.id.in_(group_ids))
        )
    ).all()
    confirmed = {g.id: g.is_confirmed for g in groups}
    return sizes, confirmed


def _queue_item(
    complaint: Complaint, sizes: dict[int, int], confirmed: dict[int, bool]
) -> StaffQueueItemOut:
    item = StaffQueueItemOut.model_validate(complaint)
    group_id = complaint.duplicate_group_id
    if group_id is not None:
        if confirmed.get(group_id):
            item.report_count = sizes.get(group_id, 1)
        else:
            item.duplicate_suggested = True
    return item


@router.get("/complaints", response_model=StaffQueueOut)
async def staff_queue(
    staff: StaffUser,
    db: DbSession,
    priority: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    moderation: bool = Query(default=False),
) -> StaffQueueOut:
    stmt = select(Complaint)
    if priority:
        stmt = stmt.where(Complaint.priority_slug == priority)
    if status_filter:
        stmt = stmt.where(Complaint.status == status_filter)
    if category:
        stmt = stmt.where(Complaint.category_slug == category)
    if moderation:
        stmt = stmt.where(Complaint.moderation_flagged.is_(True))
    if q and q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Complaint.text.ilike(like),
                Complaint.reference.ilike(like),
                Complaint.address.ilike(like),
            )
        )
    complaints = list((await db.scalars(stmt)).all())
    sizes, confirmed = await _group_maps(db, complaints)

    # Confirmed duplicate groups collapse to one row (the primary = earliest)
    collapsed: list[Complaint] = []
    seen_groups: set[int] = set()
    for complaint in sorted(complaints, key=lambda c: c.created_at):
        group_id = complaint.duplicate_group_id
        if group_id is not None and confirmed.get(group_id):
            if group_id in seen_groups:
                continue
            seen_groups.add(group_id)
        collapsed.append(complaint)

    # Unclassified rows (analysis pending/failed) surface first, then urgency
    order = priority_order()
    collapsed.sort(
        key=lambda c: (
            0 if c.priority_slug is None else 1,
            order.get(c.priority_slug or "", 99),
            -c.created_at.timestamp(),
        )
    )
    items = [_queue_item(c, sizes, confirmed) for c in collapsed]
    return StaffQueueOut(items=items, total=len(items))


@router.get("/complaints/{complaint_id}", response_model=StaffComplaintDetailOut)
async def staff_complaint_detail(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    complaint = await _get_complaint(db, complaint_id)
    sizes, confirmed = await _group_maps(db, [complaint])

    owner = await db.get(User, complaint.user_id)
    contact = StaffContactOut(
        name=mask_name(owner.full_name),
        phone=mask_phone(owner.phone),
        email=mask_email(owner.email),
    )

    analysis = await db.scalar(
        select(AIAnalysis)
        .where(
            AIAnalysis.complaint_id == complaint.id,
            AIAnalysis.result_status == ANALYSIS_RESULT_SUCCESS,
        )
        .order_by(AIAnalysis.created_at.desc())
        .limit(1)
    )
    ai = (
        StaffAIOut(
            reasoning=analysis.reasoning,
            signals=analysis.signals or [],
            moderation_flagged=analysis.moderation_flagged,
            moderation_reason=analysis.moderation_reason,
            photo_findings=analysis.photo_findings or [],
            model_name=analysis.model_name,
            analyzed_at=analysis.created_at,
        )
        if analysis is not None
        else None
    )

    duplicate = None
    if complaint.duplicate_group_id is not None:
        members = (
            await db.scalars(
                select(Complaint)
                .where(Complaint.duplicate_group_id == complaint.duplicate_group_id)
                .order_by(Complaint.created_at)
            )
        ).all()
        duplicate = StaffDuplicateOut(
            group_id=complaint.duplicate_group_id,
            is_confirmed=bool(confirmed.get(complaint.duplicate_group_id)),
            members=[StaffDuplicateMemberOut.model_validate(m) for m in members],
        )

    base = _queue_item(complaint, sizes, confirmed)
    return StaffComplaintDetailOut(
        **base.model_dump(),
        masked_text=complaint.masked_text,
        resolved_at=complaint.resolved_at,
        closed_at=complaint.closed_at,
        rejection_reason=complaint.rejection_reason,
        objection_used=complaint.objection_used,
        objection_note=complaint.objection_note,
        objection_at=complaint.objection_at,
        rating=complaint.rating,
        contact=contact,
        ai=ai,
        duplicate=duplicate,
    )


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
