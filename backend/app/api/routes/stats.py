from fastapi import APIRouter, HTTPException, status

from app.api.deps import DbSession, StaffUser
from app.core.i18n import t
from app.services import stats as stats_service

router = APIRouter(prefix="/stats", tags=["stats"])

VALID_PERIODS = {"30d", "90d", "all"}


def _check_period(period: str) -> None:
    if period not in VALID_PERIODS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=t("stats.invalid_period"),
        )


@router.get("/public")
async def public_stats(db: DbSession, period: str = "30d") -> dict:
    """Aggregate, PII-free numbers for the landing and tracking screens."""
    _check_period(period)
    return await stats_service.public_stats(db, period)


@router.get("/staff")
async def staff_stats(staff: StaffUser, db: DbSession, period: str = "30d") -> dict:
    """Komuta Merkezi overview: KPIs, duration histogram, department rates."""
    _check_period(period)
    return await stats_service.staff_stats(db, period)
