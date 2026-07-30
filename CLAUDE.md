# CLAUDE.md — Şehir Masası

## Mission prompt (read first, every session)

Build **Şehir Masası** from zero: an AI-powered municipal complaint platform (production-quality MVP for a municipality). Citizens register and submit complaints in free text with optional photos; a local LLM served by **Ollama** classifies each complaint (category, priority, responsible department, reasoning, confidence), analyzes photos, masks PII, flags abusive content, and groups duplicate reports; municipal staff triage, override, and resolve complaints in a command-center console with a live map and reports. The UI is **bilingual Turkish/English** (Turkish default, live language switch — see the 2026-07-30 i18n decision) and reproduces `ClaudeDesignOutput.html` **1:1**.

Work milestone by milestone (plan below). Within a milestone, work task by task: finish a task → verify it (typecheck / tests / run it) → **commit it immediately** → move on. Keep the milestone status and decision log in this file up to date; include those edits in the task's commit.

## Non-negotiable rules

1. **Design framework + professional judgment.** `ClaudeDesignOutput.html` (repo root) defines the design language — palette, typography, spacing, component styles, copy tone, animation feel — and every screen must stay recognizably true to it. The goal is a **professional product built within that framework**, not a pixel-for-pixel replica (user decision 2026-07-21). Prototype quirks that hurt quality (leftover/incoherent elements, usability problems, mock artifacts) get fixed directly with professional judgment — record notable deviations in the decision log. Still **ask first** for big departures: new screens, changed layouts or flows, dropping visible features, or anything that changes what the product does.
2. **Regular commit flow.** One focused commit per completed unit of work, immediately after verification — never batch a milestone into a single commit, never end a working turn with finished-but-uncommitted work, never mix unrelated changes. This applies to **every** change, not only the planned milestone tasks: a bug fix discovered along the way, a prompt tweak, a refactor, a doc update each get their own commit (e.g. `fix(ai): handle empty LLM response in preview endpoint`). The milestone plan is a roadmap, not a whitelist of what may be committed. The user has **pre-authorized committing** (do not ask permission per commit). Never push unless the user explicitly asks.
3. **LLM-only AI.** Every classification/analysis goes through the Ollama LLM. Do **not** build keyword, heuristic, or rule-based classifiers, and no non-LLM fallback of any kind.
4. **Ollama auto-starts with the project.** Backend startup (FastAPI lifespan) checks the Ollama server, spawns `ollama serve` if it isn't running, waits for health, and verifies the configured model is installed. Failures surface as clear Turkish error messages and are reflected in `/health`.
5. **Model selection by testing.** Model choices are made by a two-step process, not assumed — covering all three model roles: text analysis, vision (photo analysis), embeddings (duplicate detection):
   1. *Candidate research:* survey the Ollama library for models suited to each role (Turkish understanding, instruction following, structured output, vision support, embedding quality, size that fits local hardware) — being already installed is **not** a requirement. Present a shortlist with reasoning; the user approves which ones to pull (downloads are multi-GB).
   2. *Bench:* benchmark every model installed at bench time (including freshly pulled ones) — discovered dynamically via `ollama list` / `GET /api/tags`, never from a hardcoded list — on realistic Turkish complaints, measuring category/priority accuracy, latency, structured-output validity, and photo-analysis quality where the model supports vision. Show the comparison; the user picks the defaults. The choices live only in the `OLLAMA_MODEL` / `OLLAMA_VISION_MODEL` / `OLLAMA_EMBED_MODEL` env vars — never hardcoded.

## Language rules (strict)

- Conversation with the user: **Turkish**
- Source code (identifiers, file names, comments), commit messages, this file: **English**
- Application UI (all texts, validation, notifications, API `detail` errors): **bilingual TR/EN, Turkish default** — every user-visible string goes through the i18n layer (frontend `tr`/`en` dictionaries with enforced key parity, backend message catalog keyed off `Accept-Language`). Turkish is the source-of-truth wording; add the English counterpart in the same commit. Never hardcode a user-facing string. See the 2026-07-30 i18n decision
- README: English, short Turkish summary at the end
- Domain values: ASCII slugs + bilingual labels (`slug: "su_ve_kanalizasyon"`, `label: "Su ve Kanalizasyon"`, `label_en: "Water & Sewerage"`)
- Never call `.lower()`/`.upper()` on Turkish strings (dotless-İ problem); slugs are ASCII by design

## Commit convention

```
type(scope): imperative summary        # English, ≤ 72 chars
```

- Types: `feat` `fix` `refactor` `test` `docs` `chore` `style`
- Scopes: `backend` `web` `shared` `ai` `repo`
- Body only when the "why" isn't obvious from the summary.
- Granularity example (M2): `feat(backend): add SQLAlchemy models and initial Alembic migration` → `feat(backend): argon2 password hashing and JWT cookie auth` → `feat(backend): complaints API with reference numbers and daily cap` → `test(backend): auth and complaints API tests` — four commits, not one.
- Unplanned work follows the same rule: fixing a bug found mid-milestone is its own `fix(...)` commit (separate from the feature commit you were working on), not silently folded into the next feature commit and not left uncommitted because it "wasn't in the plan".

## Stack

- Frontend: React 19 + Vite 6 + TypeScript, react-router 7, TanStack Query 5, CSS Modules + design tokens (**no Tailwind** — bespoke design system), CSS/inline-SVG charts (prototype uses plain bars), react-leaflet + OSM (map)
- Backend: FastAPI (Python 3.13), SQLAlchemy 2 async + aiosqlite, Alembic, pydantic-settings, pyjwt + argon2-cffi (**not** passlib/python-jose — unmaintained)
- AI: **Ollama only**, three model roles: text analysis (`OLLAMA_MODEL`), photo analysis (`OLLAMA_VISION_MODEL` — may equal the text model when it supports vision, e.g. gemma3), embeddings for duplicate detection (`OLLAMA_EMBED_MODEL`). Thin `AIProvider` protocol so the provider stays swappable; structured output via Pydantic JSON schema passed as Ollama `format` (constrained decoding). Note: `qwen3` is a thinking model — the provider/bench must disable or strip thinking.
- DB: SQLite (dev), swappable to PostgreSQL by changing `DATABASE_URL`

## Architecture decisions

| Decision | Choice | Why |
|---|---|---|
| Shared domain config | `shared/domain.json` = single source of truth; frontend imports at build time (`@shared` alias), backend validates at startup, served at `GET /api/v1/meta/taxonomy` | Zero duplication |
| i18n (TR/EN) | Static UI via hand-written `tr`/`en` dictionaries (TS key-parity enforced) + locale-aware taxonomy/number/date helpers; API `detail`/validator messages via a backend catalog keyed off `Accept-Language`; notifications stored as key+params, rendered per reader; free-text (complaint body, AI reasoning) via an on-demand cached LLM "Çevir/Translate" button. Turkish default. See 2026-07-30 decision | Full bilingual without translating thousands of complaints at view time |
| AI flow | Submit → save with `analysis_status=pending` (queue shows "AI analizi bekliyor") → BackgroundTasks LLM analysis → update + notification; periodic sweep retries failed/stuck analyses | LLM takes 5–30 s; citizen never blocked |
| Live form preview | Debounced `POST /ai/preview` → same LLM and shared prompt rules, but a classification-only schema (no masked_text/PII/moderation fields) so the answer lands fast (2026-07-22); panel shows an "analiz ediliyor" state until the result lands; in-flight request cancelled on new input; preview never blocks submission. Debounce/min-length in `appConfig.ts` | User decision 2026-07-10 (no classifier, live feel kept) |
| Ollama lifecycle | `app/core/ollama_lifecycle.py` used in FastAPI lifespan: health-check → spawn `ollama serve` if down → wait ready → verify model. Env: `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_AUTOSTART` (default true), `OLLAMA_STARTUP_TIMEOUT` | User requirement |
| Auth | JWT in httpOnly `SameSite=Lax` cookie, 24 h; single `users` table with role enum (citizen/staff/admin) | XSS-safe, no token plumbing |
| Citizen access & visibility | Registration required to submit; complaints are private (owner + staff only); public track-by-reference shows masked text and no PII; citizen sees an aggregate "Bu sorunu N vatandaş bildirdi" counter on own complaints | User decision (KVKK, no new screens) |
| Status lifecycle | Alındı → İşlemde → Çözüldü → citizen objection window (one objection with required note, `OBJECTION_WINDOW_DAYS` default 7: back to İşlemde + staff notification + timeline event) → auto-close to Kapatıldı via sweep; Reddedildi = terminal reject with reason, no window | Real resolved-vs-closed distinction; user decision |
| Photos | Optional uploads on submit (count/size env-capped), stored under `backend/media/` (gitignored), served only to owner + staff through an auth-guarded endpoint; vision-model findings merged into classification | User decision; prototype form has the upload UI |
| PII masking | LLM analysis extracts PII spans and produces a masked copy; public surfaces (track-by-reference, public stats) show only the masked text; owner and staff see the original | KVKK; staff needs details to act |
| Moderation | Analysis flags profanity/abuse → complaint tagged "moderasyon" in triage; a human decides (Reddedildi with reason); AI never auto-rejects | False positives must not hurt citizens |
| Duplicate grouping | Embeddings + same category + geo radius + time window → auto-suggested group; staff confirms or splits; queue shows one row with a "+N bildirim" badge; status changes and notifications fan out to every member; same-user near-duplicate at submit → "Bu şikayeti zaten ilettiniz (ŞKT-…)" warning; thresholds/radius/window in env | Mass-duplicate reality; user decision |
| Notifications | DB table + 30 s polling | SSE is needless complexity for MVP |
| AI results | Append-only `ai_analyses` + denormalized effective category/priority/department on `complaints`; `is_category_overridden` guards staff decisions from LLM overwrite | History + fast lists |
| AI verification | Selective second-pass judge (same LLM, independent re-read) runs only on high-stakes results (kritik priority, güvenlik_ve_istismar, moderation flag, PII found, or confidence < `VERIFY_CONFIDENCE_THRESHOLD`); a "supheli" verdict sets `ai_needs_review` → "incele" triage tag, cleared when staff overrides/updates status; verdict+reason stored on `ai_analyses`; failure never blocks. Runs in the async analysis path only — preview untouched. Env: `VERIFY_ENABLED`, `VERIFY_CONFIDENCE_THRESHOLD` | Model's self-reported confidence isn't calibrated; a cheap independent read catches the costly errors without doubling cost on routine complaints |
| Related categories | LLM proposes up to 2 secondary categories in the full analysis (informational — primary category still drives routing and priority); staff curate them symmetrically (add **and** remove, like the primary override); stored on `complaints` (effective, staff-editable) + `ai_analyses` (raw, append-only), guarded by `is_category_overridden`; shown as triage tags (`+N ilgili kategori` on the queue, an editable "İlgili Kategoriler" card in the detail); the edit event is staff-internal and hidden from the citizen timeline. Level "A" of the multi-department design (visibility, not independent per-department workflow). Since category maps 1:1 to department, the UI speaks in **categories** everywhere and never spells out department names redundantly (the route action is just "Birime Yönlendir", no "→ <birim>") | A complaint often touches several departments (e.g. burst main damages road + blocks traffic); staff get the cross-department picture without a wrong tag changing routing (user decision 2026-07-25) |
| Audit/timeline | Single `complaint_events` table (status changes, overrides, KVKK contact reveals, reanalyses, related-category edits) | One lean audit stream |
| Dev servers | Vite proxy `/api` → `127.0.0.1:8000` | Same-origin cookies, no CORS |
| Reference numbers | `ŞKT-YYYY-NNNN` | Product brief |

## Domain (fixed by product brief — do not change)

- 8 categories: Güvenlik ve İstismar (→ Sosyal Hizmetler, default kritik), Yapı ve Altyapı (→ Fen İşleri), Su ve Kanalizasyon (→ Su ve Kanalizasyon Md.), Çevre ve Temizlik (→ Temizlik İşleri), Ulaşım ve Trafik (→ Ulaşım Hizmetleri), Zabıta ve Kamu Düzeni (→ Zabıta), Veterinerlik (→ Veteriner İşleri), Genel / Diğer (→ Beyaz Masa)
- 4 priorities: Kritik ▲ / Yüksek ◆ / Orta ● / Düşük ▽ (always icon + color, never color-only)
- 5 statuses: Alındı, İşlemde, Çözüldü (opens the citizen objection window), Kapatıldı (terminal — auto after the window expires, or administrative), Reddedildi (terminal — rejection with reason, no objection window)

## Design source (ClaudeDesignOutput.html)

The prototype's uncompiled source is embedded in the file as a JSON-escaped string inside a `<script type="__bundler/template">` tag — decode it (json.loads of the quoted string) to get ~2525 readable lines with every screen and inline style. Screen map in the decoded source: landing ~530, complaint form ~669, tracking ~931, citizen login ~1225, staff login ~1347, staff console shell ~1465 (Genel Bakış ~1610, Triyaj ~1799, Harita ~1928, Raporlar ~2021), data/colors ~2150–2450.

Key visual facts: brand palette `#D0EFB1 → #B3D89C → #9DC3C2 → #77A6B6 → #4D7298` (green-to-blue scale used across icon gradients like `linear-gradient(150deg,#D0EFB1,#B3D89C)`, accents, charts, the İşlemde dot); app canvas `#EEF2ED`, light sidebar `#F5F8F2` with skyline SVG, immersive teal hero `linear-gradient(180deg,#40707E,#376472,#2E5462)` with Istanbul silhouette, teardrop map pins. Status badge colors come from the prototype's `STATUS()` table, urgency badge/pin/row colors from its `URG()` table — extract both verbatim into `domain/visuals.ts`. Fonts: Bricolage Grotesque (display), Hanken Grotesk (body), IBM Plex Mono (eyebrow labels/mono numbers). All tokens live in `frontend/src/styles/tokens.css`, keyframes in `base.css`; never hardcode colors in components (sole exception: values mirrored in `domain/visuals.ts` for dynamic/inline contexts like Leaflet pins).

### Decision points to raise (ask the user when the screen is reached)

All five original candidates were resolved 2026-07-13 (see decision log): weather chip → live Open-Meteo data; e-Devlet/OTP login → TCKN+email/password model, e-Devlet button informational; star rating → real 1–5 rating on resolved complaints; "Vatandaş memnuniyeti" card → fed by real ratings; single free-text field → kept, no separate title. Anything newly discovered that seems fake or unbuildable → same rule: ask first.

The reverse also holds: UI elements we need that do **not** exist in the prototype (objection "Sorun çözülmedi" button, "Bu sorunu N vatandaş bildirdi" counter, "+N bildirim" queue badge, moderation tag, Kapatıldı and Reddedildi status badge colors — the prototype's `STATUS()` table only styles Alındı/İşlemde/Çözüldü) must be derived from the design system and shown to the user for approval when their screen is built.

M5 derived elements built and **pending user approval** (presented 2026-07-16): triage queue/detail tags (`+N bildirim` on confirmed groups where N = group size, `moderasyon`, `mükerrer önerisi`), unclassified-row ANALİZ/HATA badges with "AI analizi bekliyor" copy and a failed-analysis "Yeniden Analiz Et" action, the 2-column 5-status grid (Reddedildi demands a written reason, Alındı cannot be re-selected, "Birime Yönlendir" renders only while status is Alındı), the duplicate merge/split and moderation decision cards, photo thumbnails + AI photo-findings block, the citizen objection note in the status card, the real histogram period dropdown (Bu Ay/Son 3 Ay/Tümü ↔ 30d/90d/all), the staff bell deep-linking to triage `?ac=`, direction-aware KPI delta copy ("önceki dönem verisi yok" when no prior data), and topbar search running a triage `?q=` query (Cmd/Ctrl+K focuses). The Harita/Raporlar nav items, the map card's "Tam ekran" button and the detail "Haritada gör" link were hidden until M6 shipped those screens (2026-07-17: now visible). Adjust on feedback; log decisions when approved.

M6 derived elements built and **pending user approval** (presented 2026-07-17): the map "N şikayet görünüyor" counter counts only geolocated pins (prototype demo rows all had positions); the map popup badge falls back to the ANALİZ/HATA analysis badges when a deep-linked complaint is unclassified; "Haritada gör" renders only when the complaint has coordinates; Raporlar KPI deltas reuse the M5 direction-aware copy; satisfaction stars fill by the rounded average (prototype showed static ★★★★☆); Raporlar/Harita empty states ("Sınıflandırılmış açık şikayet bulunmuyor.", "Son 30 günde puanlanan çözüm yok."); all Raporlar figures use the 30-day window declared by the tab's "<ay yıl> · son 30 gün" subtitle; seed adds two citizen ratings (4★/5★) so the satisfaction card demos with real data.

M7 derived elements (presented 2026-07-17, same approval loop): every query surface gained Turkish loading ("Yükleniyor…", role=status) and error (role=alert, `--alert-error-ink`) states so empty-state copy never shows while data is on its way; network-level failures fall back to Turkish copy via `apiErrorMessage` (API `detail` messages pass through untouched); staff dashboards show a "canlı veriler yüklenemedi … otomatik yeniden dener" strip on query failure (30 s polling doubles as retry).

## Folder structure (target)

```
shared/                  domain.json (single source of truth)
backend/
  app/core/              settings.py (ALL env config), taxonomy.py, database.py, security.py,
                         ollama_lifecycle.py
  app/models|schemas/    SQLAlchemy models, Pydantic schemas
  app/api/routes/        auth, complaints, tracking, staff, ai, media, notifications, stats, meta, health
  app/services/          complaint, analysis, media, moderation, dedup, notification, stats, reference_number
  app/ai/                provider.py (protocol), ollama_provider.py, prompts.py
  app/config/prompts.yaml
  scripts/seed.py        idempotent demo data
  scripts/model_bench.py Ollama model comparison on labeled Turkish complaints
  tests/
  media/                 uploaded photos (gitignored)
frontend/src/
  styles/tokens.css      ALL design tokens (exact prototype values) + base.css (keyframes)
  config/appConfig.ts    frontend tunables (incl. preview debounce/min length)
  domain/taxonomy.ts     typed wrapper over @shared/domain.json (runtime drift check)
  domain/visuals.ts      URG/STATUS color tables (prototype-exact)
  api/                   client.ts, types.ts, query hooks per feature
  components/ui|layout/  badges, icons, states, silhouettes, AppShell, RequireAuth, NotificationsBell
  pages/                 landing, auth/, complaint-form/, tracking/, my-complaints/, staff/
```

## Milestones (each task inside = one commit)

- [x] M0 — Clean slate: `git init` (default branch `main`); monorepo scaffold (.gitignore, README stub, backend venv + FastAPI `/health`, Vite+React+TS shell); this CLAUDE.md in the root commit
- [x] M1 — Foundations: `shared/domain.json` + backend taxonomy validation + `GET /meta/taxonomy`; frontend `@shared` alias + typed taxonomy; design tokens/fonts/keyframes/silhouettes extracted from the prototype
- [x] M2 — Backend core: models + Alembic (incl. duplicate groups, media, moderation/PII fields, objection tracking); argon2/JWT-cookie auth; complaints API (reference numbers, daily cap, citizen objection endpoint); photo upload + auth-guarded media serving; public tracking (masked); `complaint_events`; notifications; seed; pytest
- [x] M3 — AI layer: Ollama lifecycle (auto-start + model check); `AIProvider` + `OllamaProvider` (structured output + vision + embeddings); prompts.yaml; background analysis (classification, photo findings, PII masking, moderation flags) + pending sweep + `/reanalyze`; duplicate grouping + same-user duplicate warning; objection-window auto-close sweep; `POST /ai/preview`; **model selection: research Ollama library candidates (text/vision/embedding) → user approves pulls → bench all installed → user picks defaults**
- [x] M4 — Citizen frontend: AppShell, landing, auth pages, complaint form (live LLM preview + photo upload + Leaflet location picker), Şikayetlerim (objection button inside the window), tracking (masked, "N vatandaş bildirdi" counter), notifications bell
- [x] M5 — Staff console: Komuta Merkezi KPIs + histogram; triage (filters, detail pane, AI reasoning, photos, override, status update, KVKK reveal, moderation tag, duplicate-group "+N" badge with merge/split); `/stats` endpoints
- [x] M6 — Map (teardrop pins, legend, popup card) + reports (CSS/SVG bars) + public stats
- [x] M7 — Polish & QA: a11y, empty/error/loading states, Turkish copy pass, README final, full pytest + typecheck + build, screen-by-screen visual verification against the prototype in Chrome

## Commands

```powershell
# Ollama: auto-started by the backend; manual fallback: ollama serve
# Backend (from backend/)
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
.venv\Scripts\python.exe -m pytest
# Frontend (from frontend/)
npm run dev          # http://localhost:5173, proxies /api to :8000
npm run typecheck
# Model bench (from backend/, available after M3)
.venv\Scripts\python.exe scripts\model_bench.py
```

## Gotchas (hard-won, do not relearn)

- Repo must stay out of OneDrive (already at `C:\dev`).
- pyjwt + argon2-cffi, not passlib/python-jose (both unmaintained, break on modern Python).
- Turkish dotless-İ: never case-fold Turkish domain strings; compare ASCII slugs.
- Vite proxy keeps cookies same-origin — no CORS configuration needed in dev.
- Windows PowerShell 5.1: no `&&`; use `.venv\Scripts\python.exe` explicitly.

## Decision log

- 2026-07-10 — Full rebuild from zero with fresh git history (user).
- 2026-07-10 — No keyword/heuristic classifier anywhere; Ollama LLM is the only analysis path (user).
- 2026-07-10 — Ollama must auto-start when the project starts (user).
- 2026-07-10 — Live form preview = debounced LLM call with visible loading state (user).
- 2026-07-10 — Default models (text/vision/embedding) to be chosen by the user after the M3 model bench (pending).
- 2026-07-11 — M3 bench over 9 installed models (14 labeled Turkish complaints, synthetic vision case, embedding separation): user picked `gemma3:12b` for text+vision (13/14 category, 13/14 priority, PII+moderation full) and `bge-m3` for embeddings; values live in `backend/.env` only (user).
- 2026-07-10 — Statuses stay 5: Çözüldü opens a one-shot citizen objection window (`OBJECTION_WINDOW_DAYS`, default 7); objection reverts to İşlemde; expiry auto-closes to Kapatıldı (user).
- 2026-07-10 — Photo upload is real: LLM vision analysis, owner+staff-only access (user).
- 2026-07-10 — PII masked on public surfaces only; owner and staff see the original (user).
- 2026-07-10 — Moderation: AI flags, human decides — no auto-reject (user).
- 2026-07-10 — Duplicates grouped via embeddings with staff confirmation; complaints stay private, citizen sees an aggregate counter (user).
- 2026-07-10 — All of the above integrated from the M2 schema onward, not retrofitted (user).
- 2026-07-13 — Citizen identity: registration = Ad Soyad + TCKN (real checksum validation) + email + optional phone + password; login accepts TCKN **or** email; e-Devlet button stays as a non-functional informational element ("demo sürümünde entegrasyon yok"); SMS OTP removed (user).
- 2026-07-13 — Citizen screens get a citizen sidebar (Şikayet Bildir / Şikayetlerim / Şikayet Sorgula) + real session user card; prototype's staff nav/user leakage fixed; topbar search removed on citizen screens; weather chip wired to live Open-Meteo Istanbul data; date/time real (user).
- 2026-07-13 — Landing/tracking stats come from a real public stats endpoint (resolved count, avg resolution, recently resolved, weekly series); citizens rate resolved complaints 1–5 stars, making satisfaction metrics and the M5 "Vatandaş memnuniyeti" card real (user).
- 2026-07-13 — Complaint form keeps the single free-text field (no title column); "SMS ile..." copy reworded to in-app notifications; tracking demo caption replaced by real behavior; contact section prefilled from profile, optional phone saved to profile (user).
- 2026-07-13 — Staff login: "Şifremi unuttum" stays as an informational element (Turkish demo note, same approach as the e-Devlet button); "Beni hatırla" is real (30-day session via `REMEMBER_EXPIRES_DAYS`); "Demo hesabıyla incele" logs into the seeded demo staff account (user).
- 2026-07-13 — Tracking's "Tüm çözülenleri gör" expands the recently-resolved list in place (no separate page) (user).
- 2026-07-15 — Landing and auth screens must fit 100vh with no scrollbar even on short viewports (user's is ~1280×575 CSS px): landing vertical spacings/typography gained vh floors; auth screens compress via a `max-height: 749px` media tier, where the register form's four short fields pair into a 2-column grid. At ≥900px viewport height every value sits at its prototype-exact maximum. Content pages (form, tracking, my-complaints, staff console) keep natural vertical scrolling (user).
- 2026-07-15 — M4 derived designs approved as built: tracking status timeline (+ red Reddedildi variant), the whole Şikayetlerim screen, Kapatıldı/Reddedildi badge colors in `domain/visuals.ts`, notifications dropdown panel, satisfaction shown as "X,X/5" (user).
- 2026-07-15 — Triage "Birime Yönlendir → <birim>" becomes real: routes the complaint to its department — status Alındı→İşlemde, timeline event, citizen notification (user).
- 2026-07-15 — Staff status box offers all 5 statuses (derived from the prototype's 3): Reddedildi requires a rejection reason (moderation flow), Kapatıldı is administrative closing (user).
- 2026-07-15 — Overview "Şikayet Yoğunluğu" card ships in M5 as a real Leaflet mini-map (teardrop pins + legend, real complaint coordinates); the M6 Harita tab reuses the same component full-screen (user).
- 2026-07-17 — Complaint-form location map deliberately deviates from the prototype's 168px static mock: 320px tall, always pannable and wheel-zoomable, +/− zoom buttons; "Haritadan seç" still gates click-to-pin so browsing never sets a location by accident (user).
- 2026-07-17 — "Hızlı başla" quick picks kept as prototyped, with two approved tweaks: picking focuses the textarea (caret at end), and hand-typed text is never overwritten silently — an inline confirm (duplicate-warning card style) asks first; templates replace each other without asking (user).
- 2026-07-21 — Design rule relaxed: the prototype is the design framework, not a pixel contract. Professional-judgment fixes to prototype quirks are allowed without asking (logged here); big departures (new screens, changed flows, dropped features) still ask-first (user).
- 2026-07-22 — Urgency prompt hardened: priority is judged from the objective risk of the described situation; citizen-claimed urgency ("acil", "imdat", exclamations, repetition, caps) alone never raises it (user).
- 2026-07-22 — AI latency: `OLLAMA_KEEP_ALIVE` (default 30m) on every call + text/embed model preload at startup; live preview switched to a classification-only schema sharing the same prompt base (full analysis path unchanged) (user).
- 2026-07-22 — Second-pass judge added: because the model's self-reported confidence isn't calibrated, a selective independent re-read runs on high-stakes analyses only (kritik / güvenlik_ve_istismar / moderation flag / PII found / low confidence). "supheli" verdict → "incele" triage tag + amber detail block, cleared on staff override/status; routine mid/low complaints skip it (no doubled cost). Async path only; preview untouched. `VERIFY_ENABLED`/`VERIFY_CONFIDENCE_THRESHOLD` in env (user). Derived "incele" tag + judge detail block pending user approval.
- 2026-07-21 — Numbered eyebrow labels: kept wherever they mark a real sequence (landing steps, form sections 01/02, process card 01–03, tracking timeline 01–04); the orphaned "04 —"/"05 —" prefixes on staff Genel Bakış (no 01–03 exists anywhere, prototype leftover) removed as a professional-judgment fix. Follow-up: without the numbers the remaining eyebrows just echoed their titles while the other two cards had none, so both were dropped entirely — all four Genel Bakış cards now share the single-line `cardTitle` header (user).
- 2026-07-25 — Multi-department reality discussed: since each category maps 1:1 to a department, "multi-category" *is* "multi-department". Real 311 systems use a parent request + independent per-department work orders (call it "B"); we deliberately ship **Level A** first — the LLM proposes up to 2 related categories (informational, primary routing/priority unchanged), staff curate them **symmetrically** (add and remove, since the human has final say over categorization — not because the AI is presumed wrong), tags are staff-only (hidden from citizens and from the citizen timeline). A's storage is a strict subset of B (secondary as effective + raw lists), so B stays a clean future extension. Chosen because this is a portfolio project and A delivers the cross-department picture without the lifecycle rewrite B needs (user). Derived "İlgili Kategoriler" edit card + "+N ilgili kategori" queue tag pending user approval.
- 2026-07-25 — Department names de-emphasized in the UI: since this is a demo not wired to a real municipality and category maps 1:1 to department, spelling out department names alongside categories is redundant and confusing. The related-categories card speaks in **categories** ("İlgili Kategoriler", not "Birimler") and the route action reads just "Birime Yönlendir" (no "→ <birim>"), with the department name also dropped from the citizen-facing route timeline note. Routing behaviour is unchanged (the category still routes to its department); only the redundant naming is removed. Extended app-wide 2026-07-26: dropped the redundant department chips on the complaint-form live preview and Şikayetlerim list, switched tracking (tracked complaint + recently-resolved) to category labels, and relabelled the Genel Bakış "Birimlere Göre Çözüm Oranı" card to "Kategorilere Göre…" — all via a 1:1 `categoryByDepartment` lookup so no backend change was needed. Generic no-name routing wording ("ilgili müdürlüğe yönlendirildi", "birimlere yönlendirin") deliberately kept, as it carries the routing value prop without a confusing repeated name (user).
- 2026-07-27 — Post-audit hardening (user asked to "do all recommendations" from an end-to-end audit that confirmed access control, tracking and no filler data are all sound): (1) **Login brute-force guard** — an in-memory sliding window locks an identifier after `LOGIN_MAX_ATTEMPTS` (5) failures within `LOGIN_LOCKOUT_MINUTES` (15), returning 429; success clears the counter (`core/login_guard.py`). (2) **Citizen timeline** now also hides `reanalysis` and `moderation_decision` events (alongside `secondary_categories_edit`) — staff-internal audit noise; the citizen still learns any outcome via the status change (+ rejection reason). (3) **docker-compose** for one-command startup (Ollama + FastAPI + nginx-served build; models pulled via a `setup` profile; db/media on named volumes) — both images build clean and the full stack was verified running: SPA served on :8080, seed ran in-container, tracking/stats/taxonomy reachable through the nginx→backend proxy, staff endpoint still 401 without auth. (4) **Playwright E2E** — 5 critical-path smoke specs; config auto-starts backend (seed + uvicorn, Ollama off) and Vite. Backend 74 tests + typecheck + E2E all green (user).
- 2026-07-27 — UI enhancement round (user-directed, verified in-browser via Playwright screenshots): (1) **Per-category color system** — an evocative hue per category (Güvenlik=mor, Yapı=terracotta, Su=mavi, Çevre=yeşil, Ulaşım=kehribar, Zabıta=grafit, Veterinerlik=teal, Genel=gri), chosen distinct from the priority palette; lives in `domain/visuals.ts` `CATEGORY_VISUALS` + a shared `CategoryTag` component and applied everywhere a category is named (triage list/detail/filter chips, Reports bars, Overview labels, form preview, Şikayetlerim, tracking, map popup) — `ink` for text, `accent` for dots/bars/edges, `bg` for chips. (2) **Triage redesign** — the AI assessment panel moves above the full text and reads as a lifted hero card (the product's core value leads the detail pane); queue rows compacted and the detail aside widened to 500px. (3) **Map density heat layer** — a "Pinler / Isı Haritası" toggle on the Harita tab renders a `leaflet.heat` layer (sparse=muted, dense=deep red) with a YOĞUNLUK legend, alongside the existing urgency pins. (4) **Reports downloadable summary** — a period selector (30/90 gün, Tümü) + "PDF olarak indir" produce a clean one-page printable summary (body-level print portal + `@media print` isolation; Save-as-PDF yields a real report document) (user).
- 2026-07-27 — Reports overhaul (user: Genel Bakış was carrying more analytics than Raporlar). Division decided: **Genel Bakış = quick summary, Raporlar = the rich analytical source** (Genel Bakış reads as an extract of Raporlar). Backend `staff_stats` gained `status_counts`, `rating_distribution`, `weekly_incoming` (all from the loaded complaints, no extra query). `ReportsTab` rebuilt as a period-driven report (30/90 gün, Tümü tabs drive the whole page): 6-KPI band, an 8-week incoming/resolved trend chart (`ReportsTrend.tsx`, inline SVG + avg-days line), a 2×2 distributions grid (category/priority/status/duration via a reusable `BarList`), a category performance table, a satisfaction card with a 1–5 star distribution, and a recently-resolved log. Export: the print/PDF summary (`PrintableSummary`) expanded to match, plus a dependency-free **CSV export** (`reportCsv.ts`, BOM + `;` delimiter for Excel-TR). Genel Bakış's two analytical cards gained a "Raporlarda gör →" link and the shell's Raporlar subtitle dropped the fixed "son 30 gün". Backend 74 tests + typecheck + E2E all green (user).
- 2026-07-28 — Editorial / awwwards Istanbul identity (user request: annual-report-style, city-themed, transitional design led by Raporlar, harmonized with our existing Istanbul vector art). Shipped as **Faz 1 — fully vector, MCP-independent**: reusable `EditorialHero` cover band (teal `--gradient-hero`, parallax `IstanbulSilhouette`, awwwards diagonal accent, eyebrow + big title + actions/aside slots, `compact` variant, reduced-motion safe), a dependency-free `RingChart` donut, and a **new `IstanbulPanorama`** (Süleymaniye-style mosque cluster, Maiden's Tower, a ferry, a moon) layered *behind* the crisp skyline at a slower parallax depth for a richer "generated-looking" Istanbul image drawn entirely from our own vectors. Applied to **Raporlar** (flagship cover with integrated period tabs + CSV/PDF + a %-resolution ring and hero stats) and **Genel Bakış** (compact variant, CANLI pill in the aside). Report body gained **numbered editorial section headers** (01–04, boxed index + skewed brand accent bar) and **scroll-reveal** (`useReveal` IntersectionObserver reusing the `.reveal/.reveal.in` system). The **PDF export** opens with a full-bleed Istanbul **cover page** (`print-color-adjust: exact`, `break-after: page`) before the data pages. Typecheck + E2E (5/5) green. **higgsfield MCP note:** the *photographic* backdrop layer (`EditorialHero.backgroundImage`, currently empty) is **Faz 2, gated** on the user connecting `https://mcp.higgsfield.ai/mcp` (`claude mcp add --transport http higgsfield …` + OAuth) — I cannot connect it from within a session; once connected it is a one-line additive swap. The image ask was met in the meantime from our own vector language (user). Derived editorial cover/section/PDF-cover designs pending user approval.

- 2026-07-28 — Editorial identity **pivoted from one Istanbul motif to varied per-surface geometric art** (user feedback: reusing the same skyline band on landing, auth, Raporlar, Genel Bakış *and* the PDF read as monotonous — they wanted awwwards-style designs that differ per surface, "beyond the Istanbul animation"). Chosen direction (asked via options): **soyut geometrik editoryal**. `EditorialHero` refactored to a pluggable `backdrop` slot; `EditorialBackdrops.tsx` holds two distinct compositions — a **diagonal editorial** one (skewed colour blocks + bottom-left concentric rings + crossing hairlines + dot grid) for Raporlar, and a **radial command/live-ops** one (radar rings + static sweep + centre crosshair + left dot grid) for Genel Bakış; the PDF cover got a **third** geometric composition (diagonal blocks + bottom-right rings + corner dot grid). Motion is limited to reduced-motion-safe breathing glows (HTML layers). The `IstanbulPanorama` and the hero's skyline/parallax layers were dropped; the **landing + auth Istanbul silhouette is untouched** (it stays the brand's home identity — the repetition problem was only on the staff console + PDF). `backgroundImage` (Faz 2 higgsfield layer) slot preserved. Typecheck + E2E (5/5) green (user). Derived geometric covers pending user approval.

- 2026-07-30 — **Bilingual TR/EN (i18n)** added: the app now ships a language switch; the whole UI, API messages and notifications render in the selected language, Turkish default. Chosen approach (**A**, after discussing scale — on-demand view-time translation of thousands of complaints doesn't work for list views): **hand-written dictionaries** for all static UI/labels/validation/messages/notifications + a **per-item on-demand LLM "Çevir/Translate" button** for free-text content (complaint body, AI reasoning) that can't be pre-translated (user). Layers:
  - **L1 core** — dependency-free `LocaleProvider` + `useT()`/`useLocale()`/`translate()` hooks; `tr`/`en` dictionaries with TypeScript key-parity enforcement (`Record<TranslationKey,string>` fails the typecheck on a missing/extra EN key — the core safety net); localStorage persistence (`sehir_masasi_dil`), `<html lang>` sync, `{name}` interpolation; `LocaleSwitcher` (segmented TR/EN) in every header.
  - **L2 domain** — `label_en` (+ `label_upper_en` for priorities) on `shared/domain.json`; locale-aware taxonomy helpers `categoryLabel/priorityLabelUpper/statusLabel/…(slug, locale)` + `useLabels()`; backend taxonomy exposes `label_en` too. Zabıta = "Municipal Enforcement" (not "Police").
  - **L3 static UI** — every screen localized (landing, auth, complaint form, tracking, my-complaints, Genel Bakış, Raporlar suite incl. PDF/CSV export, Triyaj + detail, Harita + density map, notifications bell, weather chip, clock, 404, error boundary). Locale-aware number/date formatting (`formatInt/formatOneDecimal`, `fmtDay/fmtDayTime/fmtAgo` take a locale) and language-neutral duration buckets (backend returns `"0-1"`; UI appends the localized gün/days).
  - **L4 backend messages** — `app/core/i18n.py` catalog (TR/EN) + a pure-ASGI `LocaleMiddleware` that sets a request-scoped locale from `Accept-Language` (ASGI, so the ContextVar reaches endpoints *and* Pydantic validators); every `HTTPException detail` and validator message goes through `t()`. Frontend sends `Accept-Language` from the stored locale.
  - **L5 notifications** — stored as `message_key` + `params` (JSON), rendered in the reader's locale at read time (a `status_slug` param expands to a localized status label); `body` kept nullable as a legacy fallback. Migration `d9b2f1a4c7e8`. The notifications query is keyed by locale so switching refetches.
  - **L6 free-text translation** — `OllamaProvider.translate(text, target_lang)` (plain-text generate, thinking stripped) + `POST /ai/translate` (auth-guarded) with a `translations` DB cache keyed by `(sha256(text), target_lang)` (migration `e1c3a7b95f2d`); reusable `TranslatableText` component wires a "Çevir/Translate" toggle onto the triage complaint body + AI reasoning. Prompt lives in `prompts.yaml` (stays English-instruction; the LLM prompts themselves are **not** in the message catalog).
  - Verify: frontend `tsc` clean; backend **86** tests green (`test_i18n.py` +7, `test_translate.py` +4, notification-render test +1; notification/staff tests updated for key+params). higgsfield Faz 2 image slot still gated/untouched.

## Known issues

- (none yet)
