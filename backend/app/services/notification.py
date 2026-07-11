from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Notification, User, UserRole

NOTIF_STATUS_CHANGE = "status_change"
NOTIF_OBJECTION = "objection"
NOTIF_ANALYSIS_DONE = "analysis_done"


async def notify_user(
    db: AsyncSession,
    user_id: int,
    type: str,
    body: str,
    complaint_id: int | None = None,
) -> None:
    db.add(
        Notification(user_id=user_id, type=type, body=body, complaint_id=complaint_id)
    )


async def notify_staff(
    db: AsyncSession, type: str, body: str, complaint_id: int | None = None
) -> None:
    """Fan a notification out to every staff/admin user."""
    staff_ids = await db.scalars(
        select(User.id).where(User.role.in_([UserRole.STAFF.value, UserRole.ADMIN.value]))
    )
    for user_id in staff_ids:
        db.add(
            Notification(
                user_id=user_id, type=type, body=body, complaint_id=complaint_id
            )
        )
