import asyncio
from contextlib import asynccontextmanager, suppress
from typing import AsyncIterator

from fastapi import FastAPI

from app.api.routes import (
    ai,
    auth,
    complaints,
    health,
    media,
    meta,
    notifications,
    staff,
    stats,
    tracking,
)
from app.core.ollama_lifecycle import ensure_ollama_ready, preload_models
from app.core.settings import settings
from app.core.taxonomy import load_taxonomy
from app.services.sweep import sweep_loop


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # Fail fast if shared/domain.json is missing or drifted
    load_taxonomy()
    # Non-fatal: state lands in /health; analyses queue until Ollama is ready
    await ensure_ollama_ready()
    # Warm the models in the background so the first request is fast
    preload_task = asyncio.create_task(preload_models())
    sweep_task = (
        asyncio.create_task(sweep_loop()) if settings.sweep_enabled else None
    )
    try:
        yield
    finally:
        for task in (preload_task, sweep_task):
            if task is not None:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task


app = FastAPI(title="Şehir Masası API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(meta.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(complaints.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(media.router, prefix="/api/v1")
app.include_router(tracking.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(stats.router, prefix="/api/v1")
