# Şehir Masası

AI-powered municipal complaint platform (production-quality MVP). Citizens register and submit free-text complaints with optional photos; a **local LLM served by Ollama** classifies each complaint (category, priority, responsible department, reasoning, confidence), analyzes photos, masks PII, flags abusive content, and groups duplicate reports. Municipal staff triage, override, and resolve complaints in a command-center console with live KPIs, a real-coordinate density map and reports. The UI is **bilingual (Turkish/English, Turkish default)** with a live language switch.

## Features

- **Citizen:** registration with TCKN checksum validation, complaint form with live AI preview (debounced LLM call), photo upload, Leaflet location picker, complaint tracking by reference number (PII-masked public surface), objection window on resolved complaints, 1–5 star ratings, in-app notifications.
- **AI (Ollama only, no heuristics):** structured-output classification via Pydantic JSON schema (constrained decoding), vision analysis of uploaded photos with inappropriate-image flagging, PII span masking, text & image abuse flagging (human decides — AI never auto-rejects), embedding-based duplicate grouping with staff confirm/split plus a same-user resubmit guard, background analysis with retry sweep.
- **Staff console:** Komuta Merkezi overview (live KPIs, duration histogram, department rates, density mini-map), triage queue with filters and deep links, category override, 5-status lifecycle with rejection reasons, KVKK-audited contact reveal, full-screen map with urgency filter, reports tab fed by real statistics.
- **Bilingual (TR/EN):** live language switch; the whole UI, API messages, validation and notifications render in the selected language via hand-written dictionaries + a backend message catalog (Turkish default). Free-text content that can't be pre-translated (complaint bodies, AI reasoning) gets an on-demand, server-cached LLM "Çevir/Translate" button.

## Stack

- **Frontend:** React 19 + Vite 6 + TypeScript, react-router 7, TanStack Query 5, CSS Modules + design tokens, react-leaflet + OSM (`frontend/`)
- **Backend:** FastAPI (Python 3.13), SQLAlchemy 2 async + aiosqlite, Alembic, pyjwt + argon2-cffi (`backend/`)
- **AI:** Ollama — three model roles: text analysis, vision, embeddings; model names live only in `backend/.env`
- **DB:** SQLite (dev), swappable to PostgreSQL via `DATABASE_URL`

## Setup

### Run with Docker (one command)

Requires only Docker. Ollama, the API and the nginx-served frontend come up as three services:

```bash
docker compose up --build                              # → http://localhost:8080
docker compose --profile setup run --rm ollama-pull    # one-time: pull the AI models (several GB)
```

Until the models are pulled, `GET /health` reports `degraded` and complaints are accepted but stay "AI analizi bekliyor" until the pending sweep classifies them. The SQLite database and uploaded media persist on named volumes.

### Manual setup

Prerequisites: Python 3.13, Node 22+, [Ollama](https://ollama.com).

```powershell
# Backend (from backend/)
py -3.13 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
# configure models (see below), then create the schema + demo data:
.venv\Scripts\python.exe scripts\seed.py

# Frontend (from frontend/)
npm install
```

### Model configuration

Model choices are benchmarked, not assumed. Pull candidates, then compare every installed model on labeled Turkish complaints:

```powershell
# from backend/
.venv\Scripts\python.exe scripts\model_bench.py
```

Put the winners in `backend/.env`:

```ini
OLLAMA_MODEL=gemma3:12b         # text analysis
OLLAMA_VISION_MODEL=gemma3:12b  # photo analysis
OLLAMA_EMBED_MODEL=bge-m3       # duplicate-detection embeddings
```

The backend auto-starts `ollama serve` on boot (`OLLAMA_AUTOSTART=true` by default) and reports model/server state at `GET /health`.

## Development

```powershell
# Backend (from backend/)
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Frontend (from frontend/)
npm run dev        # http://localhost:5173, proxies /api to :8000
npm run typecheck
npm run build

# Tests (from backend/)
.venv\Scripts\python.exe -m pytest

# End-to-end smoke tests (from frontend/) — auto-starts backend + frontend
npx playwright install chromium   # once
npm run e2e
```

Demo accounts (seeded, password `SehirMasasi1!`): `vatandas@demo.tr` (citizen), `personel@demo.tr` (staff), `admin@demo.tr` (admin).

## Configuration

All backend settings live in `backend/app/core/settings.py` and are overridable via `backend/.env`. Highlights:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | SQLite in `backend/` | swap to PostgreSQL here |
| `SECRET_KEY` | dev value | **change in production** (sessions are forgeable otherwise) |
| `COOKIE_SECURE` | `false` | set `true` behind HTTPS so the auth cookie is HTTPS-only |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCKOUT_MINUTES` | 5 / 15 | login brute-force lockout window |
| `DAILY_COMPLAINT_CAP` | 10 | per-citizen daily submission cap |
| `OBJECTION_WINDOW_DAYS` | 7 | citizen objection window after "Çözüldü" |
| `MEDIA_MAX_FILES` / `MEDIA_MAX_SIZE_MB` | 3 / 5 | photo upload caps |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama server |
| `OLLAMA_MODEL` / `OLLAMA_VISION_MODEL` / `OLLAMA_EMBED_MODEL` | — | model roles (required) |
| `OLLAMA_KEEP_ALIVE` | `30m` | keep models loaded between requests (`-1` = forever); also preloaded at startup |
| `VERIFY_ENABLED` / `VERIFY_CONFIDENCE_THRESHOLD` | `true` / `60` | second-pass judge on high-stakes analyses; "supheli" verdict tags a complaint for staff review |
| `DEDUP_SIMILARITY_THRESHOLD` / `DEDUP_RADIUS_M` / `DEDUP_TIME_WINDOW_HOURS` | 0.72 / 300 / 72 | duplicate grouping |
| `SWEEP_INTERVAL_SECONDS` | 60 | analysis retry + auto-close sweep |

### Production hardening

The defaults ship for local development. Before a real deployment, in `backend/.env`:

- set a strong random `SECRET_KEY` (e.g. `python -c "import secrets; print(secrets.token_hex(32))"`) — the built-in dev value makes session cookies forgeable;
- set `COOKIE_SECURE=true` and serve over HTTPS;
- point `DATABASE_URL` at PostgreSQL for concurrent access.

The backend logs a startup warning while the dev `SECRET_KEY` or `COOKIE_SECURE=false` are still in use.

## Internationalization (TR/EN)

Turkish is the default and source-of-truth language; English is a full parallel translation, chosen with a header switch (persisted in `localStorage`).

- **Static UI** — frontend `tr`/`en` dictionaries (`frontend/src/i18n/`) with **TypeScript-enforced key parity**: a missing or extra English key fails `npm run typecheck`. Taxonomy labels, numbers and dates are locale-aware.
- **API messages** — a backend catalog (`backend/app/core/i18n.py`); a pure-ASGI middleware resolves the request locale from `Accept-Language` (sent by the frontend from the stored choice), so every `HTTPException` detail and validation message is returned in the reader's language.
- **Notifications** — stored as a message key + params and rendered in the reader's language at read time, so a notification created in one language reads correctly in the other.
- **Free text** — complaint bodies and AI reasoning can't be pre-translated, so a per-item "Çevir/Translate" button calls `POST /ai/translate` (Ollama), cached per `(text, language)` in the `translations` table.

## Repository layout

```
shared/       domain.json — single source of truth for categories/priorities/statuses
backend/      FastAPI app, SQLAlchemy models, Alembic migrations, AI provider, tests
frontend/     React SPA (citizen pages + staff console)
```

---

## Türkçe Özet

Şehir Masası, vatandaşların serbest metinle (isteğe bağlı fotoğraflı) şikayet ilettiği, yerel bir LLM'in (Ollama) her şikayeti sınıflandırdığı, kişisel verileri maskelediği, uygunsuz içeriği işaretlediği ve mükerrer bildirimleri gruplandırdığı; belediye personelinin ise canlı harita ve raporlarla donatılmış bir komuta merkezinden şikayetleri yönettiği yapay zekâ destekli bir belediye şikayet platformudur. Arayüz **çift dillidir (Türkçe/İngilizce, varsayılan Türkçe)**; üstteki dil anahtarıyla tüm arayüz, API mesajları ve bildirimler seçilen dilde görünür, serbest metinler ise istek üzerine LLM ile çevrilir. Kurulum: `backend/` içinde sanal ortam kurup bağımlılıkları yükleyin, `backend/.env` dosyasında Ollama modellerini tanımlayın, `scripts\seed.py` ile demo veriyi oluşturun; ardından backend'i (`uvicorn app.main:app --port 8000`) ve frontend'i (`npm run dev`) başlatın. Demo hesap parolası: `SehirMasasi1!`.
