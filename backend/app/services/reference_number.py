"""ŞKT-YYYY-NNNN reference numbers backed by a per-year counter row."""

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timeutil import utc_now
from app.models import ReferenceCounter

REFERENCE_PREFIX = "ŞKT"


async def next_reference(db: AsyncSession) -> str:
    """Increment the current year's counter inside the caller's transaction."""
    year = utc_now().year
    counter = await db.get(ReferenceCounter, year, with_for_update=True)
    if counter is None:
        counter = ReferenceCounter(year=year, counter=0)
        db.add(counter)
    counter.counter += 1
    return f"{REFERENCE_PREFIX}-{year}-{counter.counter:04d}"
