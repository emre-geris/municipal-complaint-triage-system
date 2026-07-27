# Build context MUST be the repo root (see docker-compose.yml): the backend
# reads ../shared/domain.json at startup, so both trees are copied into the
# image preserving the repo layout (/app/backend + /app/shared).
FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONIOENCODING=utf-8 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app/backend

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ /app/backend/
COPY shared/ /app/shared/

# Ollama runs as its own compose service — never auto-spawn it in-container.
# Persistent data (SQLite db + uploaded media) lives on a mounted volume;
# actual values come from docker-compose.yml and can be overridden there.
ENV OLLAMA_AUTOSTART=false \
    DATABASE_URL="sqlite+aiosqlite:////data/app.db" \
    MEDIA_ROOT="/data/media"

EXPOSE 8000

# seed.py runs Alembic migrations to head, then idempotently seeds demo data.
CMD ["sh", "-c", "python scripts/seed.py && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
