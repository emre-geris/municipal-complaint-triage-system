"""Staff status transitions with timeline events, citizen notifications and
duplicate-group fan-out."""

from fastapi import HTTPException, status as http_status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import t
from app.core.settings import settings
from app.core.taxonomy import status_slugs
from app.core.timeutil import utc_now
from app.models import Complaint, ComplaintEvent, DuplicateGroup, User
from app.models.complaint import (
    STATUS_ALINDI,
    STATUS_COZULDU,
    STATUS_KAPATILDI,
    STATUS_REDDEDILDI,
    TERMINAL_STATUSES,
)
from app.models.event import EVENT_STATUS_CHANGE
from app.services import notification


def _citizen_message(
    complaint: Complaint, target: str, reason: str | None
) -> tuple[str, dict]:
    """Notification (message_key, params) for a citizen-facing status change —
    rendered in the reader's locale at read time."""
    ref = complaint.reference
    if target == STATUS_COZULDU:
        return "notif.status.resolved", {
            "ref": ref,
            "days": settings.objection_window_days,
        }
    if target == STATUS_REDDEDILDI:
        return "notif.status.rejected", {"ref": ref, "reason": reason}
    if target == STATUS_KAPATILDI:
        return "notif.status.closed", {"ref": ref}
    return "notif.status.updated", {"ref": ref, "status_slug": target}


def _apply_status(complaint: Complaint, target: str, reason: str | None) -> None:
    complaint.status = target
    if target == STATUS_COZULDU:
        complaint.resolved_at = utc_now()
    elif target == STATUS_KAPATILDI:
        complaint.closed_at = utc_now()
    elif target == STATUS_REDDEDILDI:
        complaint.closed_at = utc_now()
        complaint.rejection_reason = reason


async def _group_members(db: AsyncSession, complaint: Complaint) -> list[Complaint]:
    """The complaint plus every member of its confirmed duplicate group."""
    if complaint.duplicate_group_id is None:
        return [complaint]
    group = await db.get(DuplicateGroup, complaint.duplicate_group_id)
    if group is None or not group.is_confirmed:
        return [complaint]
    members = (
        await db.scalars(
            select(Complaint).where(
                Complaint.duplicate_group_id == complaint.duplicate_group_id
            )
        )
    ).all()
    return list(members)


async def update_status(
    db: AsyncSession,
    staff: User,
    complaint: Complaint,
    target: str,
    note: str | None = None,
    rejection_reason: str | None = None,
) -> Complaint:
    if target not in status_slugs():
        raise HTTPException(
            status_code=http_status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=t("status.invalid"),
        )
    if target == STATUS_ALINDI:
        raise HTTPException(
            status_code=http_status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=t("status.cannot_revert_received"),
        )
    if complaint.status in TERMINAL_STATUSES:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail=t("status.terminal_locked"),
        )
    if complaint.status == target:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail=t("status.already_in_status"),
        )
    if target == STATUS_REDDEDILDI and not (rejection_reason or "").strip():
        raise HTTPException(
            status_code=http_status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=t("status.rejection_reason_required"),
        )

    # Status changes and notifications fan out to every confirmed group member
    for member in await _group_members(db, complaint):
        if member.status in TERMINAL_STATUSES or member.status == target:
            continue
        previous = member.status
        _apply_status(member, target, rejection_reason)
        member.ai_needs_review = False  # a human has acted on the complaint
        db.add(
            ComplaintEvent(
                complaint_id=member.id,
                actor_user_id=staff.id,
                event_type=EVENT_STATUS_CHANGE,
                payload={"from": previous, "to": target, "note": note},
            )
        )
        message_key, params = _citizen_message(member, target, rejection_reason)
        await notification.notify_user(
            db,
            member.user_id,
            notification.NOTIF_STATUS_CHANGE,
            message_key,
            params,
            complaint_id=member.id,
        )

    await db.commit()
    await db.refresh(complaint)
    return complaint
