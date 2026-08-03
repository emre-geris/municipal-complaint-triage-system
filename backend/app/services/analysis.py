"""Background LLM analysis: classification, photo findings, PII masking,
moderation flags. Runs in its own session after the HTTP response; the
citizen is never blocked on the LLM."""

import logging
import time

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.ollama_provider import AIProviderError, get_provider
from app.ai.provider import VERDICT_SUSPECT, AnalysisVerification, ComplaintAnalysis
from app.core import ollama_lifecycle
from app.core.database import SessionLocal
from app.core.settings import settings
from app.core.taxonomy import load_taxonomy
from app.models import AIAnalysis, Complaint, MediaFile
from app.models.analysis import ANALYSIS_RESULT_FAILED, ANALYSIS_RESULT_SUCCESS
from app.models.complaint import (
    ANALYSIS_COMPLETED,
    ANALYSIS_FAILED,
    ANALYSIS_PENDING,
    ANALYSIS_PROCESSING,
    TERMINAL_STATUSES,
)
from app.services import notification

logger = logging.getLogger(__name__)


def _department_for(category_slug: str) -> str | None:
    for category in load_taxonomy().categories:
        if category.slug == category_slug:
            return category.department
    return None


# Judge triggers reference the LLM's own output, not the complaint text —
# there is no keyword path here (taxonomy slugs are ASCII by design)
_CRITICAL_PRIORITY = "kritik"
_SAFETY_CATEGORY = "guvenlik_ve_istismar"


def _needs_verification(analysis: ComplaintAnalysis) -> bool:
    """High-stakes results get a second-pass judge read; the routine bulk
    (mid/low priority, clean text, confident) skips the extra LLM cost."""
    return (
        analysis.priority_slug == _CRITICAL_PRIORITY
        or analysis.category_slug == _SAFETY_CATEGORY
        or analysis.moderation_flagged
        or bool(analysis.pii_spans)
        or analysis.confidence < settings.verify_confidence_threshold
    )


async def _verify(
    complaint_id: int, text: str, analysis: ComplaintAnalysis
) -> AnalysisVerification | None:
    """Best-effort judge pass — a failure never blocks the analysis itself."""
    if not (settings.verify_enabled and _needs_verification(analysis)):
        return None
    try:
        return await get_provider().verify_analysis(text, analysis)
    except AIProviderError as exc:
        logger.warning("verification failed for complaint %s: %s", complaint_id, exc)
        return None


async def _photo_findings(
    db: AsyncSession, complaint: Complaint
) -> tuple[list[dict], list[str]]:
    """Run the vision model over every uploaded photo of the complaint."""
    provider = get_provider()
    media_files = (
        await db.scalars(
            select(MediaFile)
            .where(MediaFile.complaint_id == complaint.id)
            .order_by(MediaFile.id)
        )
    ).all()
    findings: list[dict] = []
    notes: list[str] = []
    for media in media_files:
        path = settings.media_root / media.stored_name
        if not path.is_file():
            continue
        finding = await provider.analyze_photo(path.read_bytes(), complaint.text)
        findings.append(
            {
                "media_id": media.id,
                "description": finding.description,
                "observations": finding.observations,
                "matches_text": finding.matches_text,
                "inappropriate": finding.inappropriate,
                "flag_reason": finding.flag_reason,
            }
        )
        notes.append(finding.description)
        notes.extend(finding.observations)
    return findings, notes


def _photo_moderation(findings: list[dict]) -> tuple[bool, str | None]:
    """Fold image-level moderation into the complaint's moderation flag: any
    inappropriate photo trips the same 'moderasyon' tag the text path uses, so
    a human still makes the call (AI never auto-rejects)."""
    flagged = any(f.get("inappropriate") for f in findings)
    reason = next(
        (f.get("flag_reason") for f in findings if f.get("inappropriate")),
        None,
    )
    return flagged, reason


async def run_analysis(complaint_id: int) -> None:
    """Analyze one complaint end to end; safe to call repeatedly."""
    async with SessionLocal() as db:
        complaint = await db.get(Complaint, complaint_id)
        if complaint is None or complaint.status in TERMINAL_STATUSES:
            return
        if complaint.analysis_status == ANALYSIS_PROCESSING:
            return  # another run is already on it
        complaint.analysis_status = ANALYSIS_PROCESSING
        await db.commit()

        started = time.monotonic()
        try:
            findings, photo_notes = await _photo_findings(db, complaint)
            provider = get_provider()
            analysis = await provider.analyze_complaint(
                complaint.text, photo_notes or None
            )
        except (AIProviderError, OSError) as exc:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.warning("analysis failed for complaint %s: %s", complaint_id, exc)
            db.add(
                AIAnalysis(
                    complaint_id=complaint.id,
                    model_name=settings.ollama_model,
                    result_status=ANALYSIS_RESULT_FAILED,
                    error=str(exc)[:2000],
                    duration_ms=duration_ms,
                )
            )
            complaint.analysis_status = ANALYSIS_FAILED
            await db.commit()
            return

        verification = await _verify(complaint_id, complaint.text, analysis)

        # Combine text moderation with image moderation: an inappropriate photo
        # trips the same 'moderasyon' tag as abusive text (human still decides).
        photo_flagged, photo_reason = _photo_moderation(findings)
        moderation_flagged = analysis.moderation_flagged or photo_flagged
        moderation_reason = analysis.moderation_reason or photo_reason

        duration_ms = int((time.monotonic() - started) * 1000)
        department_slug = _department_for(analysis.category_slug)
        db.add(
            AIAnalysis(
                complaint_id=complaint.id,
                model_name=settings.ollama_model,
                result_status=ANALYSIS_RESULT_SUCCESS,
                category_slug=analysis.category_slug,
                priority_slug=analysis.priority_slug,
                department_slug=department_slug,
                secondary_categories=analysis.secondary_categories or None,
                confidence=analysis.confidence,
                reasoning=analysis.reasoning,
                signals=analysis.signals,
                detected_language=analysis.detected_language,
                masked_text=analysis.masked_text,
                pii_spans=[span.model_dump() for span in analysis.pii_spans],
                moderation_flagged=moderation_flagged,
                moderation_reason=moderation_reason,
                photo_findings=findings or None,
                verification_verdict=verification.verdict if verification else None,
                verification_reason=verification.reason if verification else None,
                duration_ms=duration_ms,
            )
        )

        # Denormalize effective values; staff overrides are never overwritten
        if not complaint.is_category_overridden:
            complaint.category_slug = analysis.category_slug
            complaint.priority_slug = analysis.priority_slug
            complaint.department_slug = department_slug
            complaint.secondary_categories = analysis.secondary_categories or None
        complaint.ai_confidence = analysis.confidence
        complaint.masked_text = analysis.masked_text
        complaint.moderation_flagged = moderation_flagged
        complaint.ai_needs_review = (
            verification is not None and verification.verdict == VERDICT_SUSPECT
        )

        # A rerun may have been requested while we were working (photo upload)
        await db.refresh(complaint, attribute_names=["analysis_status"])
        if complaint.analysis_status == ANALYSIS_PROCESSING:
            complaint.analysis_status = ANALYSIS_COMPLETED

        await notification.notify_user(
            db,
            complaint.user_id,
            notification.NOTIF_ANALYSIS_DONE,
            "notif.analysis_done",
            {"ref": complaint.reference},
            complaint_id=complaint.id,
        )
        await db.commit()

    # Duplicate grouping runs on its own session after a successful analysis
    if ollama_lifecycle.current_status.ok:
        from app.services import dedup

        try:
            await dedup.group_complaint(complaint_id)
        except Exception:  # never let grouping kill the pipeline
            logger.exception("duplicate grouping failed for %s", complaint_id)


def queue_analysis(background_tasks, complaint: Complaint) -> None:
    """Mark pending and schedule the background run (FastAPI BackgroundTasks)."""
    complaint.analysis_status = ANALYSIS_PENDING
    background_tasks.add_task(run_analysis, complaint.id)
