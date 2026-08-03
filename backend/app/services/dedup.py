"""Duplicate detection: embeddings + same category + geo radius + time window.

Auto-suggested groups stay unconfirmed until staff confirms or splits them;
the same-user check warns citizens who resubmit a near-identical complaint.
"""

import logging
import math
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.ollama_provider import get_provider
from app.core.database import SessionLocal
from app.core.settings import settings
from app.core.timeutil import utc_now
from app.models import Complaint, ComplaintEmbedding, ComplaintEvent, DuplicateGroup
from app.models.complaint import STATUS_REDDEDILDI
from app.models.event import EVENT_DUPLICATE_GROUPED

logger = logging.getLogger(__name__)


def cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(x * x for x in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_earth_m = 6_371_000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return 2 * radius_earth_m * math.asin(math.sqrt(a))


async def embed_and_store(db: AsyncSession, complaint: Complaint) -> list[float]:
    """Embed the complaint text and upsert its embedding row."""
    provider = get_provider()
    vector = (await provider.embed([complaint.text]))[0]
    row = await db.get(ComplaintEmbedding, complaint.id)
    if row is None:
        row = ComplaintEmbedding(
            complaint_id=complaint.id,
            model_name=settings.ollama_embed_model,
            vector=vector,
        )
        db.add(row)
    else:
        row.model_name = settings.ollama_embed_model
        row.vector = vector
    return vector


async def group_complaint(complaint_id: int) -> None:
    """Attach the complaint to a duplicate group when all criteria match."""
    async with SessionLocal() as db:
        complaint = await db.get(Complaint, complaint_id)
        if complaint is None or complaint.category_slug is None:
            return
        vector = await embed_and_store(db, complaint)
        await db.commit()

        if complaint.lat is None or complaint.lon is None:
            return  # geo radius is part of the criteria; no location, no grouping

        window_start = utc_now() - timedelta(hours=settings.dedup_time_window_hours)
        candidates = (
            await db.execute(
                select(Complaint, ComplaintEmbedding)
                .join(
                    ComplaintEmbedding,
                    ComplaintEmbedding.complaint_id == Complaint.id,
                )
                .where(
                    Complaint.id != complaint.id,
                    Complaint.category_slug == complaint.category_slug,
                    Complaint.status != STATUS_REDDEDILDI,
                    Complaint.created_at >= window_start,
                    Complaint.lat.is_not(None),
                    Complaint.lon.is_not(None),
                )
            )
        ).all()

        best_match: Complaint | None = None
        best_score = 0.0
        for candidate, embedding in candidates:
            distance = haversine_m(
                complaint.lat, complaint.lon, candidate.lat, candidate.lon
            )
            if distance > settings.dedup_radius_m:
                continue
            score = cosine_similarity(vector, embedding.vector)
            if score >= settings.dedup_similarity_threshold and score > best_score:
                best_match = candidate
                best_score = score

        if best_match is None:
            return

        if best_match.duplicate_group_id is not None:
            group_id = best_match.duplicate_group_id
        else:
            group = DuplicateGroup()
            db.add(group)
            await db.flush()
            group_id = group.id
            best_match.duplicate_group_id = group_id
            db.add(
                ComplaintEvent(
                    complaint_id=best_match.id,
                    event_type=EVENT_DUPLICATE_GROUPED,
                    payload={"group_id": group_id, "auto": True},
                )
            )
        complaint.duplicate_group_id = group_id
        db.add(
            ComplaintEvent(
                complaint_id=complaint.id,
                event_type=EVENT_DUPLICATE_GROUPED,
                payload={
                    "group_id": group_id,
                    "auto": True,
                    "similarity": round(best_score, 3),
                    "matched_reference": best_match.reference,
                },
            )
        )
        await db.commit()
        logger.info(
            "complaint %s joined duplicate group %s (score %.3f)",
            complaint.reference,
            group_id,
            best_score,
        )


async def find_same_user_duplicate(
    db: AsyncSession, user_id: int, text: str
) -> Complaint | None:
    """Near-duplicate check at submit time for the same citizen.

    Uses an OUTER join so a very recent complaint whose embedding hasn't been
    computed yet (background analysis still running) is still considered — its
    embedding is computed on the fly here. Otherwise rapid-fire resubmits would
    slip past the warning until the first one's embedding lands.
    """
    window_start = utc_now() - timedelta(hours=settings.dedup_time_window_hours)
    rows = (
        await db.execute(
            select(Complaint, ComplaintEmbedding)
            .outerjoin(
                ComplaintEmbedding, ComplaintEmbedding.complaint_id == Complaint.id
            )
            .where(
                Complaint.user_id == user_id,
                Complaint.status != STATUS_REDDEDILDI,
                Complaint.created_at >= window_start,
            )
        )
    ).all()
    if not rows:
        return None
    provider = get_provider()
    vector = (await provider.embed([text]))[0]
    # Embed candidates that don't have a stored embedding yet, in one batch.
    pending = [candidate for candidate, embedding in rows if embedding is None]
    pending_vectors: dict[int, list[float]] = {}
    if pending:
        vectors = await provider.embed([candidate.text for candidate in pending])
        pending_vectors = {c.id: v for c, v in zip(pending, vectors)}
    for candidate, embedding in rows:
        candidate_vector = (
            embedding.vector if embedding is not None else pending_vectors.get(candidate.id)
        )
        if candidate_vector is None:
            continue
        if cosine_similarity(vector, candidate_vector) >= (
            settings.dedup_same_user_threshold
        ):
            return candidate
    return None
