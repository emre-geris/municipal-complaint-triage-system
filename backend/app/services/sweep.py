"""Periodic sweep: retries pending/failed analyses, resets stuck runs and
auto-closes resolved complaints whose objection window expired."""

import asyncio
import logging
from datetime import timedelta

from sqlalchemy import select

from app.core import ollama_lifecycle
from app.core.database import SessionLocal
from app.core.settings import settings
from app.core.timeutil import utc_now
from app.models import Complaint, ComplaintEvent
from app.models.complaint import (
    ANALYSIS_FAILED,
    ANALYSIS_PENDING,
    ANALYSIS_PROCESSING,
    STATUS_COZULDU,
    STATUS_KAPATILDI,
    TERMINAL_STATUSES,
)
from app.models.event import EVENT_STATUS_CHANGE
from app.services import notification
from app.services.analysis import run_analysis

logger = logging.getLogger(__name__)


async def _reset_stuck(db) -> int:
    threshold = utc_now() - timedelta(seconds=settings.analysis_stuck_after_seconds)
    stuck = (
        await db.scalars(
            select(Complaint).where(
                Complaint.analysis_status == ANALYSIS_PROCESSING,
                Complaint.updated_at < threshold,
            )
        )
    ).all()
    for complaint in stuck:
        complaint.analysis_status = ANALYSIS_PENDING
    return len(stuck)


async def _retry_candidates(db) -> list[int]:
    threshold = utc_now() - timedelta(seconds=settings.analysis_retry_after_seconds)
    rows = (
        await db.scalars(
            select(Complaint.id).where(
                Complaint.analysis_status.in_([ANALYSIS_PENDING, ANALYSIS_FAILED]),
                Complaint.status.not_in(TERMINAL_STATUSES),
                Complaint.updated_at < threshold,
            )
        )
    ).all()
    return list(rows)


async def _auto_close_expired(db) -> int:
    deadline = utc_now() - timedelta(days=settings.objection_window_days)
    expired = (
        await db.scalars(
            select(Complaint).where(
                Complaint.status == STATUS_COZULDU,
                Complaint.resolved_at.is_not(None),
                Complaint.resolved_at < deadline,
            )
        )
    ).all()
    for complaint in expired:
        complaint.status = STATUS_KAPATILDI
        complaint.closed_at = utc_now()
        db.add(
            ComplaintEvent(
                complaint_id=complaint.id,
                event_type=EVENT_STATUS_CHANGE,
                payload={"from": STATUS_COZULDU, "to": STATUS_KAPATILDI, "auto": True},
            )
        )
        await notification.notify_user(
            db,
            complaint.user_id,
            notification.NOTIF_STATUS_CHANGE,
            f"{complaint.reference} numaralı şikayetinizin itiraz süresi doldu "
            "ve kaydınız kapatıldı.",
            complaint_id=complaint.id,
        )
    return len(expired)


async def sweep_once() -> dict[str, int]:
    """One sweep pass; returns counters (useful for tests and logging)."""
    if not ollama_lifecycle.current_status.ok:
        await ollama_lifecycle.ensure_ollama_ready()

    async with SessionLocal() as db:
        stuck = await _reset_stuck(db)
        closed = await _auto_close_expired(db)
        await db.commit()
        retry_ids = (
            await _retry_candidates(db)
            if ollama_lifecycle.current_status.ok
            else []
        )

    # Sequential retries — a local LLM must not be hammered in parallel
    for complaint_id in retry_ids:
        await run_analysis(complaint_id)

    counters = {"stuck_reset": stuck, "auto_closed": closed, "retried": len(retry_ids)}
    if any(counters.values()):
        logger.info("sweep: %s", counters)
    return counters


async def sweep_loop() -> None:
    """Runs for the app lifetime; cancelled on shutdown."""
    while True:
        try:
            await sweep_once()
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("sweep pass failed")
        await asyncio.sleep(settings.sweep_interval_seconds)
