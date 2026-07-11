from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI

from app.api.routes import (
    auth,
    complaints,
    health,
    media,
    meta,
    notifications,
    staff,
    tracking,
)
from app.core.ollama_lifecycle import ensure_ollama_ready
from app.core.taxonomy import load_taxonomy


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # Fail fast if shared/domain.json is missing or drifted
    load_taxonomy()
    # Non-fatal: state lands in /health; analyses queue until Ollama is ready
    await ensure_ollama_ready()
    yield


app = FastAPI(title="Şehir Masası API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(meta.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(complaints.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(media.router, prefix="/api/v1")
app.include_router(tracking.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
