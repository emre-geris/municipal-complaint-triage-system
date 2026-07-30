from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select, update

from app.api.deps import CurrentUser, DbSession
from app.core.i18n import get_request_locale, t
from app.models import Notification
from app.schemas.notification import NotificationListOut, NotificationOut
from app.services.notification import render_notification

router = APIRouter(prefix="/notifications", tags=["notifications"])

_LIST_LIMIT = 50


def _to_out(notification: Notification) -> NotificationOut:
    """Serialize with the body rendered in the reader's locale."""
    return NotificationOut(
        id=notification.id,
        complaint_id=notification.complaint_id,
        type=notification.type,
        body=render_notification(notification, get_request_locale()),
        is_read=notification.is_read,
        created_at=notification.created_at,
    )


@router.get("", response_model=NotificationListOut)
async def list_notifications(user: CurrentUser, db: DbSession) -> NotificationListOut:
    items = (
        await db.scalars(
            select(Notification)
            .where(Notification.user_id == user.id)
            .order_by(Notification.created_at.desc(), Notification.id.desc())
            .limit(_LIST_LIMIT)
        )
    ).all()
    unread = await db.scalar(
        select(func.count())
        .select_from(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
    )
    return NotificationListOut(
        items=[_to_out(n) for n in items],
        unread_count=unread or 0,
    )


@router.patch("/{notification_id}/read", response_model=NotificationOut)
async def mark_read(
    notification_id: int, user: CurrentUser, db: DbSession
) -> NotificationOut:
    notification = await db.get(Notification, notification_id)
    if notification is None or notification.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=t("notification.not_found")
        )
    notification.is_read = True
    await db.commit()
    await db.refresh(notification)
    return _to_out(notification)


@router.post("/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_read(user: CurrentUser, db: DbSession) -> None:
    await db.execute(
        update(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    await db.commit()
