from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.core.timeutil import ensure_utc, utc_now
from app.models import Complaint, ComplaintEvent, DuplicateGroup, User
from app.models.complaint import STATUS_ALINDI, STATUS_COZULDU, STATUS_ISLEMDE
from app.models.event import EVENT_CREATED, EVENT_OBJECTION
from app.schemas.complaint import ComplaintCreate
from app.services import notification
from app.services.reference_number import next_reference


async def _check_daily_cap(db: AsyncSession, user: User) -> None:
    # Cap is computed over the current UTC day
    day_start = utc_now().replace(hour=0, minute=0, second=0, microsecond=0)
    count = await db.scalar(
        select(func.count())
        .select_from(Complaint)
        .where(Complaint.user_id == user.id, Complaint.created_at >= day_start)
    )
    if count is not None and count >= settings.daily_complaint_cap:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Günlük şikayet limitine ulaştınız. Lütfen yarın tekrar deneyin.",
        )


async def create_complaint(
    db: AsyncSession, user: User, body: ComplaintCreate
) -> Complaint:
    await _check_daily_cap(db, user)
    complaint = Complaint(
        reference=await next_reference(db),
        user_id=user.id,
        text=body.text,
        lat=body.lat,
        lon=body.lon,
        address=body.address,
    )
    db.add(complaint)
    await db.flush()
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=user.id,
            event_type=EVENT_CREATED,
            payload={"status": STATUS_ALINDI},
        )
    )
    await db.commit()
    await db.refresh(complaint)
    return complaint


async def report_count(db: AsyncSession, complaint: Complaint) -> int:
    """Confirmed duplicate-group size shown as 'Bu sorunu N vatandaş bildirdi'."""
    if complaint.duplicate_group_id is None:
        return 1
    group = await db.get(DuplicateGroup, complaint.duplicate_group_id)
    if group is None or not group.is_confirmed:
        return 1
    count = await db.scalar(
        select(func.count())
        .select_from(Complaint)
        .where(Complaint.duplicate_group_id == complaint.duplicate_group_id)
    )
    return count or 1


def objection_deadline(complaint: Complaint):
    if complaint.resolved_at is None:
        return None
    return ensure_utc(complaint.resolved_at) + timedelta(
        days=settings.objection_window_days
    )


async def submit_objection(
    db: AsyncSession, user: User, complaint: Complaint, note: str
) -> Complaint:
    if complaint.status != STATUS_COZULDU:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="İtiraz yalnızca 'Çözüldü' durumundaki şikayetler için yapılabilir.",
        )
    if complaint.objection_used:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu şikayet için itiraz hakkınızı zaten kullandınız.",
        )
    deadline = objection_deadline(complaint)
    if deadline is None or utc_now() > deadline:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="İtiraz süresi doldu. Şikayet kapatılmıştır.",
        )

    complaint.status = STATUS_ISLEMDE
    complaint.objection_used = True
    complaint.objection_note = note
    complaint.objection_at = utc_now()
    complaint.resolved_at = None
    db.add(
        ComplaintEvent(
            complaint_id=complaint.id,
            actor_user_id=user.id,
            event_type=EVENT_OBJECTION,
            payload={"note": note, "from": STATUS_COZULDU, "to": STATUS_ISLEMDE},
        )
    )
    await notification.notify_staff(
        db,
        notification.NOTIF_OBJECTION,
        f"{complaint.reference} numaralı şikayet için vatandaş itirazı: çözüm yeterli bulunmadı.",
        complaint_id=complaint.id,
    )
    await db.commit()
    await db.refresh(complaint)
    return complaint
