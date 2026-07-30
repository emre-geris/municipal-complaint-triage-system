from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import DEFAULT_LOCALE, MESSAGES
from app.core.taxonomy import status_label
from app.models import Notification, User, UserRole

NOTIF_STATUS_CHANGE = "status_change"
NOTIF_OBJECTION = "objection"
NOTIF_ANALYSIS_DONE = "analysis_done"


async def notify_user(
    db: AsyncSession,
    user_id: int,
    type: str,
    message_key: str,
    params: dict[str, Any] | None = None,
    complaint_id: int | None = None,
) -> None:
    db.add(
        Notification(
            user_id=user_id,
            type=type,
            message_key=message_key,
            params=params,
            complaint_id=complaint_id,
        )
    )


async def notify_staff(
    db: AsyncSession,
    type: str,
    message_key: str,
    params: dict[str, Any] | None = None,
    complaint_id: int | None = None,
) -> None:
    """Fan a notification out to every staff/admin user."""
    staff_ids = await db.scalars(
        select(User.id).where(User.role.in_([UserRole.STAFF.value, UserRole.ADMIN.value]))
    )
    for user_id in staff_ids:
        db.add(
            Notification(
                user_id=user_id,
                type=type,
                message_key=message_key,
                params=params,
                complaint_id=complaint_id,
            )
        )


def render_notification(notification: Notification, locale: str) -> str:
    """Render a notification's text in the reader's locale.

    Prefers the localizable message_key + params; falls back to the legacy
    stored `body`. A `status_slug` param is expanded into a localized status
    label so status-change notifications read correctly in either language.
    """
    key = notification.message_key
    if not key:
        return notification.body or ""
    params: dict[str, Any] = dict(notification.params or {})
    if "status_slug" in params:
        params.setdefault("status", status_label(params["status_slug"], locale))
    entry = MESSAGES.get(key)
    if entry is None:
        return notification.body or key
    template = entry.get(locale) or entry.get(DEFAULT_LOCALE) or key
    try:
        return template.format(**params)
    except (KeyError, IndexError):
        return template
