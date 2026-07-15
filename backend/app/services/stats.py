"""Public statistics: resolved volume, resolution speed, citizen satisfaction.

Aggregations run in Python over the resolved set — fine at MVP scale and
portable across SQLite/PostgreSQL datetime semantics.
"""

from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timeutil import ensure_utc, utc_now
from app.models import Complaint
from app.models.complaint import STATUS_COZULDU, STATUS_KAPATILDI

RESOLVED_STATUSES = (STATUS_COZULDU, STATUS_KAPATILDI)
PERIOD_DAYS = {"30d": 30, "90d": 90}
WEEKLY_BUCKETS = 8
# Tracking shows 3 collapsed and expands in place to the full list
RECENT_LIMIT = 10


def _resolution_days(complaint: Complaint) -> float:
    delta = ensure_utc(complaint.resolved_at) - ensure_utc(complaint.created_at)
    return delta.total_seconds() / 86400


def _window_stats(resolved: list[Complaint]) -> dict:
    count = len(resolved)
    avg_days = (
        round(sum(_resolution_days(c) for c in resolved) / count, 1) if count else None
    )
    ratings = [c.rating for c in resolved if c.rating is not None]
    return {
        "resolved_count": count,
        "avg_resolution_days": avg_days,
        "satisfaction_avg": round(sum(ratings) / len(ratings), 1) if ratings else None,
        "satisfaction_count": len(ratings),
        "rated_share_pct": round(len(ratings) / count * 100) if count else None,
    }


async def public_stats(db: AsyncSession, period: str) -> dict:
    now = utc_now()
    resolved_all = (
        await db.scalars(
            select(Complaint)
            .where(
                Complaint.status.in_(RESOLVED_STATUSES),
                Complaint.resolved_at.is_not(None),
            )
            .order_by(Complaint.resolved_at.desc())
        )
    ).all()

    def resolved_between(start: datetime | None, end: datetime) -> list[Complaint]:
        return [
            c
            for c in resolved_all
            if (start is None or ensure_utc(c.resolved_at) >= start)
            and ensure_utc(c.resolved_at) < end
        ]

    days = PERIOD_DAYS.get(period)
    if days is None:  # "all"
        current = resolved_all
        previous = None
    else:
        current = resolved_between(now - timedelta(days=days), now)
        previous = resolved_between(
            now - timedelta(days=2 * days), now - timedelta(days=days)
        )

    stats = _window_stats(current)
    prev_stats = _window_stats(previous) if previous is not None else None

    def delta_pct(cur: int, prev: int | None) -> int | None:
        if prev is None or prev == 0:
            return None
        return round((cur - prev) / prev * 100)

    recently = [
        {
            "masked_text": c.masked_text,
            "address": c.address,
            "department_slug": c.department_slug,
            "duration_days": round(_resolution_days(c), 1),
            "resolved_at": ensure_utc(c.resolved_at).isoformat(),
        }
        for c in resolved_all[:RECENT_LIMIT]
        if c.masked_text  # public surface: masked text only
    ]

    weekly_resolved: list[int] = []
    weekly_avg_days: list[float | None] = []
    for i in range(WEEKLY_BUCKETS - 1, -1, -1):
        bucket = resolved_between(
            now - timedelta(weeks=i + 1), now - timedelta(weeks=i)
        )
        weekly_resolved.append(len(bucket))
        weekly_avg_days.append(
            round(sum(_resolution_days(c) for c in bucket) / len(bucket), 1)
            if bucket
            else None
        )

    return {
        "period": period,
        **stats,
        "resolved_delta_pct": (
            delta_pct(stats["resolved_count"], prev_stats["resolved_count"])
            if prev_stats
            else None
        ),
        "avg_resolution_delta_days": (
            round(stats["avg_resolution_days"] - prev_stats["avg_resolution_days"], 1)
            if prev_stats
            and stats["avg_resolution_days"] is not None
            and prev_stats["avg_resolution_days"] is not None
            else None
        ),
        "satisfaction_delta": (
            round(stats["satisfaction_avg"] - prev_stats["satisfaction_avg"], 1)
            if prev_stats
            and stats["satisfaction_avg"] is not None
            and prev_stats["satisfaction_avg"] is not None
            else None
        ),
        "recently_resolved": recently,
        "weekly_resolved": weekly_resolved,
        "weekly_avg_days": weekly_avg_days,
    }
