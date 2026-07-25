from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select

from app.ai.provider import MAX_SECONDARY_CATEGORIES
from app.api.deps import DbSession, StaffUser
from app.core.pii import mask_email, mask_name, mask_phone
from app.core.taxonomy import (
    category_department,
    category_slugs,
    priority_order,
)
from app.models import Complaint, ComplaintEvent, DuplicateGroup, User
from app.models.analysis import ANALYSIS_RESULT_SUCCESS, AIAnalysis
from app.models.complaint import STATUS_ALINDI, STATUS_ISLEMDE, TERMINAL_STATUSES
from app.models.event import (
    EVENT_CATEGORY_OVERRIDE,
    EVENT_DUPLICATE_GROUPED,
    EVENT_KVKK_REVEAL,
    EVENT_MODERATION_DECISION,
    EVENT_REANALYSIS,
    EVENT_SECONDARY_EDIT,
)
from app.schemas.complaint import ComplaintOut
from app.schemas.staff import (
    ContactRevealOut,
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


class CategoryOverrideRequest(BaseModel):
    category_slug: str


class SecondaryCategoriesRequest(BaseModel):
    category_slugs: list[str]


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


async def _latest_analysis(db: DbSession, complaint: Complaint) -> AIAnalysis | None:
    return await db.scalar(
        select(AIAnalysis)
        .where(
            AIAnalysis.complaint_id == complaint.id,
            AIAnalysis.result_status == ANALYSIS_RESULT_SUCCESS,
        )
        .order_by(AIAnalysis.created_at.desc())
        .limit(1)
    )


async def _build_detail(db: DbSession, complaint: Complaint) -> StaffComplaintDetailOut:
    sizes, confirmed = await _group_maps(db, [complaint])

    owner = await db.get(User, complaint.user_id)
    contact = StaffContactOut(
        name=mask_name(owner.full_name),
        phone=mask_phone(owner.phone),
        email=mask_email(owner.email),
    )

    analysis = await _latest_analysis(db, complaint)
    ai = (
        StaffAIOut(
            category_slug=analysis.category_slug,
            priority_slug=analysis.priority_slug,
            confidence=analysis.confidence,
            reasoning=analysis.reasoning,
            signals=analysis.signals or [],
            moderation_flagged=analysis.moderation_flagged,
            moderation_reason=analysis.moderation_reason,
            photo_findings=analysis.photo_findings or [],
            verification_verdict=analysis.verification_verdict,
            verification_reason=analysis.verification_reason,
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


@router.get("/complaints/{complaint_id}", response_model=StaffComplaintDetailOut)
async def staff_complaint_detail(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    complaint = await _get_complaint(db, complaint_id)
    return await _build_detail(db, complaint)


@router.post(
    "/complaints/{complaint_id}/contact-reveal", response_model=ContactRevealOut
)
async def reveal_contact(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> ContactRevealOut:
    """KVKK: returns the real contact fields and audits the access."""
    complaint = await _get_complaint(db, complaint_id)
    owner = await db.get(User, complaint.user_id)
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=staff.id,
            event_type=EVENT_KVKK_REVEAL,
            payload={"fields": ["name", "phone", "email"]},
        )
    )
    await db.commit()
    return ContactRevealOut(name=owner.full_name, phone=owner.phone, email=owner.email)


@router.patch("/complaints/{complaint_id}/category", response_model=StaffComplaintDetailOut)
async def override_category(
    complaint_id: int, body: CategoryOverrideRequest, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    complaint = await _get_complaint(db, complaint_id)
    if body.category_slug not in category_slugs():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Geçersiz kategori.",
        )
    if complaint.status in TERMINAL_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Kapatılmış veya reddedilmiş şikayetin kategorisi değiştirilemez.",
        )
    if complaint.category_slug == body.category_slug:
        return await _build_detail(db, complaint)

    analysis = await _latest_analysis(db, complaint)
    previous = complaint.category_slug
    complaint.category_slug = body.category_slug
    complaint.department_slug = category_department(body.category_slug)
    # A category can't be both primary and secondary
    if complaint.secondary_categories:
        remaining = [
            s for s in complaint.secondary_categories if s != body.category_slug
        ]
        complaint.secondary_categories = remaining or None
    complaint.is_category_overridden = True
    complaint.ai_needs_review = False  # a human has reviewed the AI decision
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=staff.id,
            event_type=EVENT_CATEGORY_OVERRIDE,
            payload={
                "from": previous,
                "to": body.category_slug,
                "ai_category": analysis.category_slug if analysis else None,
            },
        )
    )
    await db.commit()
    await db.refresh(complaint)
    return await _build_detail(db, complaint)


@router.patch(
    "/complaints/{complaint_id}/secondary-categories",
    response_model=StaffComplaintDetailOut,
)
async def set_secondary_categories(
    complaint_id: int,
    body: SecondaryCategoriesRequest,
    staff: StaffUser,
    db: DbSession,
) -> StaffComplaintDetailOut:
    """Staff curates the related-category tags (add or remove). Informational
    only — never changes the primary routing or priority. The primary category
    is excluded automatically; the list is capped and de-duplicated."""
    complaint = await _get_complaint(db, complaint_id)
    if complaint.status in TERMINAL_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Kapatılmış veya reddedilmiş şikayetin etiketleri değiştirilemez.",
        )
    if complaint.category_slug is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="İlgili kategori eklemek için önce şikayet sınıflandırılmalıdır.",
        )
    valid = category_slugs()
    cleaned: list[str] = []
    for slug in body.category_slugs:
        if slug not in valid:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Geçersiz kategori.",
            )
        if slug == complaint.category_slug or slug in cleaned:
            continue  # skip the primary and any duplicates
        cleaned.append(slug)
    if len(cleaned) > MAX_SECONDARY_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"En fazla {MAX_SECONDARY_CATEGORIES} ilgili kategori eklenebilir.",
        )
    previous = list(complaint.secondary_categories or [])
    if cleaned == previous:
        return await _build_detail(db, complaint)
    complaint.secondary_categories = cleaned or None
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=staff.id,
            event_type=EVENT_SECONDARY_EDIT,
            payload={"from": previous, "to": cleaned},
        )
    )
    await db.commit()
    await db.refresh(complaint)
    return await _build_detail(db, complaint)


@router.post("/complaints/{complaint_id}/route", response_model=StaffComplaintDetailOut)
async def route_to_department(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    """'Birime Yönlendir' — hands the complaint to its department (Alındı→İşlemde)."""
    complaint = await _get_complaint(db, complaint_id)
    if complaint.department_slug is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Yönlendirme için önce kategori ataması gereklidir.",
        )
    if complaint.status != STATUS_ALINDI:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Şikayet zaten yönlendirilmiş.",
        )
    # Department == category here (1:1), so the routed department is already
    # implied by the complaint's category — don't repeat its name in the note.
    complaint = await status_service.update_status(
        db, staff, complaint, STATUS_ISLEMDE, note="Birime yönlendirildi"
    )
    return await _build_detail(db, complaint)


@router.post(
    "/complaints/{complaint_id}/moderation-clear",
    response_model=StaffComplaintDetailOut,
)
async def clear_moderation_flag(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    """Human decision on an AI moderation flag: keep the complaint in flow."""
    complaint = await _get_complaint(db, complaint_id)
    if not complaint.moderation_flagged:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu şikayet için moderasyon işareti bulunmuyor.",
        )
    complaint.moderation_flagged = False
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=staff.id,
            event_type=EVENT_MODERATION_DECISION,
            payload={"decision": "cleared"},
        )
    )
    await db.commit()
    await db.refresh(complaint)
    return await _build_detail(db, complaint)


async def _get_group(db: DbSession, complaint: Complaint) -> DuplicateGroup:
    if complaint.duplicate_group_id is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Şikayetin mükerrer grubu bulunmuyor.",
        )
    group = await db.get(DuplicateGroup, complaint.duplicate_group_id)
    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Şikayetin mükerrer grubu bulunmuyor.",
        )
    return group


@router.post(
    "/complaints/{complaint_id}/duplicate/confirm",
    response_model=StaffComplaintDetailOut,
)
async def confirm_duplicate_group(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    complaint = await _get_complaint(db, complaint_id)
    group = await _get_group(db, complaint)
    if group.is_confirmed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Grup zaten birleştirilmiş."
        )
    group.is_confirmed = True
    members = (
        await db.scalars(
            select(Complaint).where(Complaint.duplicate_group_id == group.id)
        )
    ).all()
    for member in members:
        db.add(
            ComplaintEvent(
                complaint_id=member.id,
                actor_user_id=staff.id,
                event_type=EVENT_DUPLICATE_GROUPED,
                payload={"action": "confirm", "group_id": group.id},
            )
        )
    await db.commit()
    await db.refresh(complaint)
    return await _build_detail(db, complaint)


@router.post(
    "/complaints/{complaint_id}/duplicate/split",
    response_model=StaffComplaintDetailOut,
)
async def split_duplicate_group(
    complaint_id: int, staff: StaffUser, db: DbSession
) -> StaffComplaintDetailOut:
    """Dissolves the group: every member becomes an independent complaint."""
    complaint = await _get_complaint(db, complaint_id)
    group = await _get_group(db, complaint)
    members = (
        await db.scalars(
            select(Complaint).where(Complaint.duplicate_group_id == group.id)
        )
    ).all()
    for member in members:
        member.duplicate_group_id = None
        db.add(
            ComplaintEvent(
                complaint_id=member.id,
                actor_user_id=staff.id,
                event_type=EVENT_DUPLICATE_GROUPED,
                payload={"action": "split", "group_id": group.id},
            )
        )
    await db.delete(group)
    await db.commit()
    await db.refresh(complaint)
    return await _build_detail(db, complaint)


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
