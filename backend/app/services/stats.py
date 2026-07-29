"""Public statistics: resolved volume, resolution speed, citizen satisfaction.

Aggregations run in Python over the resolved set — fine at MVP scale and
portable across SQLite/PostgreSQL datetime semantics.
"""

from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.taxonomy import priority_order
from app.core.timeutil import ensure_utc, utc_now
from app.models import Complaint
from app.models.complaint import (
    STATUS_ALINDI,
    STATUS_COZULDU,
    STATUS_ISLEMDE,
    STATUS_KAPATILDI,
    STATUS_REDDEDILDI,
)

# Canonical status order for the reports "durum dağılımı"
STATUS_ORDER = (
    STATUS_ALINDI,
    STATUS_ISLEMDE,
    STATUS_COZULDU,
    STATUS_KAPATILDI,
    STATUS_REDDEDILDI,
)

RESOLVED_STATUSES = (STATUS_COZULDU, STATUS_KAPATILDI)
OPEN_STATUSES = (STATUS_ALINDI, STATUS_ISLEMDE)
PERIOD_DAYS = {"30d": 30, "90d": 90}
WEEKLY_BUCKETS = 8
# Tracking shows 3 collapsed and expands in place to the full list
RECENT_LIMIT = 10
# Prototype durBars buckets (upper bound exclusive, None = open-ended).
# Labels are language-neutral ranges; the UI appends the localized "gün"/"days"
# unit so the histogram reads correctly in both TR and EN.
DURATION_BUCKETS: list[tuple[str, float, float | None]] = [
    ("0-1", 0, 1),
    ("1-2", 1, 2),
    ("2-3", 2, 3),
    ("3-5", 3, 5),
    ("5+", 5, None),
]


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


def _is_open_at(complaint: Complaint, at: datetime) -> bool:
    """Approximate historical openness from creation/resolution timestamps."""
    if ensure_utc(complaint.created_at) > at:
        return False
    resolved = ensure_utc(complaint.resolved_at) if complaint.resolved_at else None
    closed = ensure_utc(complaint.closed_at) if complaint.closed_at else None
    if resolved is not None and resolved <= at:
        return False
    if closed is not None and closed <= at:
        return False
    return True


async def staff_stats(db: AsyncSession, period: str) -> dict:
    """Komuta Merkezi KPIs, resolution histogram and department rates."""
    now = utc_now()
    days = PERIOD_DAYS.get(period)
    complaints = (await db.scalars(select(Complaint))).all()

    open_complaints = [c for c in complaints if c.status in OPEN_STATUSES]
    open_count = len(open_complaints)
    critical_pending = sum(
        1 for c in open_complaints if c.priority_slug == "kritik"
    )
    open_delta_pct = None
    if days is not None:
        open_previous = sum(1 for c in complaints if _is_open_at(c, now - timedelta(days=days)))
        if open_previous:
            open_delta_pct = round((open_count - open_previous) / open_previous * 100)

    def resolved_between(start: datetime | None, end: datetime) -> list[Complaint]:
        return [
            c
            for c in complaints
            if c.status in RESOLVED_STATUSES
            and c.resolved_at is not None
            and (start is None or ensure_utc(c.resolved_at) >= start)
            and ensure_utc(c.resolved_at) < end
        ]

    if days is None:
        current = resolved_between(None, now)
        previous = None
    else:
        current = resolved_between(now - timedelta(days=days), now)
        previous = resolved_between(
            now - timedelta(days=2 * days), now - timedelta(days=days)
        )

    resolved_count = len(current)
    avg_days = (
        round(sum(_resolution_days(c) for c in current) / resolved_count, 1)
        if resolved_count
        else None
    )
    resolved_delta_pct = None
    avg_delta_days = None
    if previous is not None and previous:
        resolved_delta_pct = round((resolved_count - len(previous)) / len(previous) * 100)
        prev_avg = round(
            sum(_resolution_days(c) for c in previous) / len(previous), 1
        )
        if avg_days is not None:
            avg_delta_days = round(avg_days - prev_avg, 1)

    durations = [_resolution_days(c) for c in current]
    histogram = [
        {
            "label": label,
            "count": sum(
                1 for d in durations if d >= low and (high is None or d < high)
            ),
        }
        for label, low, high in DURATION_BUCKETS
    ]

    by_department: dict[str, dict[str, int]] = {}
    for c in complaints:
        if c.department_slug is None:
            continue
        bucket = by_department.setdefault(c.department_slug, {"total": 0, "resolved": 0})
        bucket["total"] += 1
        if c.status in RESOLVED_STATUSES:
            bucket["resolved"] += 1
    department_rates = sorted(
        (
            {
                "department_slug": slug,
                "total": counts["total"],
                "resolved": counts["resolved"],
                "rate_pct": round(counts["resolved"] / counts["total"] * 100),
            }
            for slug, counts in by_department.items()
        ),
        key=lambda row: (-row["rate_pct"], -row["total"]),
    )

    # Raporlar: open-complaint breakdowns (analysis-pending complaints have
    # no category/priority yet and are excluded from both)
    by_category: dict[str, int] = {}
    for c in open_complaints:
        if c.category_slug is not None:
            by_category[c.category_slug] = by_category.get(c.category_slug, 0) + 1
    category_counts = sorted(
        ({"category_slug": slug, "count": count} for slug, count in by_category.items()),
        key=lambda row: (-row["count"], row["category_slug"]),
    )

    classified_open = [c for c in open_complaints if c.priority_slug is not None]
    priority_split = [
        {
            "priority_slug": slug,
            "count": (count := sum(1 for c in classified_open if c.priority_slug == slug)),
            "pct": round(count / len(classified_open) * 100) if classified_open else 0,
        }
        for slug, _ in sorted(priority_order().items(), key=lambda item: item[1])
    ]

    # Durum dağılımı: every complaint's current status (snapshot funnel)
    status_counts = [
        {"status_slug": slug, "count": sum(1 for c in complaints if c.status == slug)}
        for slug in STATUS_ORDER
    ]

    # Puan dağılımı: 1–5 star counts among this period's resolved complaints
    rating_distribution = [
        {"rating": r, "count": sum(1 for c in current if c.rating == r)}
        for r in range(1, 6)
    ]

    # Haftalık gelen (created_at) — pairs with public_stats.weekly_resolved
    weekly_incoming: list[int] = []
    for i in range(WEEKLY_BUCKETS - 1, -1, -1):
        start = now - timedelta(weeks=i + 1)
        end = now - timedelta(weeks=i)
        weekly_incoming.append(
            sum(1 for c in complaints if start <= ensure_utc(c.created_at) < end)
        )

    return {
        "period": period,
        "open_count": open_count,
        "open_delta_pct": open_delta_pct,
        "critical_pending": critical_pending,
        "resolved_count": resolved_count,
        "resolved_delta_pct": resolved_delta_pct,
        "avg_resolution_days": avg_days,
        "avg_resolution_delta_days": avg_delta_days,
        "duration_histogram": histogram,
        "department_rates": department_rates,
        "category_counts": category_counts,
        "priority_split": priority_split,
        "status_counts": status_counts,
        "rating_distribution": rating_distribution,
        "weekly_incoming": weekly_incoming,
    }
