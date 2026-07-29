from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import DbSession
from app.core.i18n import t
from app.core.timeutil import ensure_utc
from app.models import Complaint, ComplaintEvent
from app.models.event import EVENT_CREATED, EVENT_STATUS_CHANGE
from app.schemas.tracking import TrackingOut, TrackingStep
from app.services.reference_number import REFERENCE_PREFIX

router = APIRouter(prefix="/tracking", tags=["tracking"])


def _normalize_reference(raw: str) -> str:
    """Accept 'ŞKT-2026-0001', ASCII 'SKT-...' or bare '2026-0001'."""
    ref = raw.strip()
    if ref.upper().startswith("SKT-"):
        ref = f"{REFERENCE_PREFIX}-{ref[4:]}"
    if not ref.startswith(REFERENCE_PREFIX):
        ref = f"{REFERENCE_PREFIX}-{ref}"
    return ref


@router.get("/{reference}", response_model=TrackingOut)
async def track_by_reference(reference: str, db: DbSession) -> TrackingOut:
    normalized = _normalize_reference(reference)
    complaint = await db.scalar(
        select(Complaint).where(Complaint.reference == normalized)
    )
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("tracking.not_found"),
        )

    events = (
        await db.scalars(
            select(ComplaintEvent)
            .where(
                ComplaintEvent.complaint_id == complaint.id,
                ComplaintEvent.event_type.in_([EVENT_CREATED, EVENT_STATUS_CHANGE]),
            )
            .order_by(ComplaintEvent.created_at)
        )
    ).all()
    steps: list[TrackingStep] = []
    for event in events:
        payload = event.payload or {}
        step_status = payload.get("to") or payload.get("status")
        if step_status:
            steps.append(
                TrackingStep(status=step_status, at=ensure_utc(event.created_at))
            )

    # Public surface: masked text only, never the original, no PII fields
    return TrackingOut(
        reference=complaint.reference,
        status=complaint.status,
        created_at=ensure_utc(complaint.created_at),
        masked_text=complaint.masked_text,
        category_slug=complaint.category_slug,
        department_slug=complaint.department_slug,
        steps=steps,
    )
