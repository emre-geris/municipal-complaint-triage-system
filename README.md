# Şehir Masası

AI-powered municipal complaint platform. Citizens submit free-text complaints (with optional photos); a local LLM served by Ollama classifies each complaint (category, priority, responsible department), analyzes photos, masks PII, flags abusive content, and groups duplicate reports. Municipal staff triage, override, and resolve complaints in a command-center console with a live map and reports. The entire UI is in Turkish.

> **Status:** work in progress — this README will be completed as the project is built.

## Stack

- **Frontend:** React 19 + Vite 6 + TypeScript (`frontend/`)
- **Backend:** FastAPI, Python 3.13 (`backend/`)
- **AI:** Ollama (local LLM — text, vision, embeddings)
- **DB:** SQLite (dev), PostgreSQL-swappable

## Development

```powershell
# Backend (from backend/)
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Frontend (from frontend/)
npm run dev   # http://localhost:5173, proxies /api to :8000
```

---

## Türkçe Özet

Şehir Masası, vatandaşların serbest metinle (isteğe bağlı fotoğraflı) şikayet ilettiği, yerel bir LLM'in (Ollama) her şikayeti sınıflandırdığı, kişisel verileri maskelediği ve mükerrer bildirimleri gruplandırdığı; belediye personelinin ise canlı harita ve raporlarla donatılmış bir komuta merkezinden şikayetleri yönettiği yapay zeka destekli bir belediye şikayet platformudur. Proje geliştirme aşamasındadır.
