from fastapi import APIRouter, HTTPException, status

from app.api.deps import DbSession
from app.services import stats as stats_service

router = APIRouter(prefix="/stats", tags=["stats"])

VALID_PERIODS = {"30d", "90d", "all"}


@router.get("/public")
async def public_stats(db: DbSession, period: str = "30d") -> dict:
    """Aggregate, PII-free numbers for the landing and tracking screens."""
    if period not in VALID_PERIODS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Geçersiz dönem. Kullanılabilir: 30d, 90d, all.",
        )
    return await stats_service.public_stats(db, period)
