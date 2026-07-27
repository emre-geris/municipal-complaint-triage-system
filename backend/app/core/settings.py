"""Application settings — every environment variable lives here."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Database (SQLite in dev; PostgreSQL by swapping DATABASE_URL)
    database_url: str = f"sqlite+aiosqlite:///{BACKEND_DIR / 'app.db'}"

    # Auth
    # >= 32 bytes (RFC 7518 HS256 minimum); override in production
    secret_key: str = "dev-only-secret-change-me-0123456789abcdef"
    jwt_expires_hours: int = 24
    remember_expires_days: int = 30  # "Beni hatırla" session length
    auth_cookie_name: str = "sehir_masasi_oturum"
    cookie_secure: bool = False  # set true behind HTTPS in production
    # Login brute-force guard: lock an identifier after N failed attempts
    # within the window (in-memory sliding window, see core/login_guard.py)
    login_max_attempts: int = 5
    login_lockout_minutes: int = 15

    # Complaints
    daily_complaint_cap: int = 10
    objection_window_days: int = 7

    # Media uploads
    media_root: Path = BACKEND_DIR / "media"
    media_max_files: int = 3
    media_max_size_mb: int = 5

    # Ollama — model names live ONLY in env (never hardcoded); set via .env
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = ""  # text analysis
    ollama_vision_model: str = ""  # photo analysis (may equal the text model)
    ollama_embed_model: str = ""  # embeddings for duplicate detection
    ollama_autostart: bool = True
    ollama_startup_timeout: int = 60  # seconds to wait for `ollama serve`
    ollama_request_timeout: int = 180  # seconds per LLM call (local models are slow)
    # Keep models loaded between requests so calls skip the multi-second
    # model load ("-1" = never unload); models are also preloaded at startup
    ollama_keep_alive: str = "30m"

    # Second-pass judge on high-stakes analyses (critical priority, safety
    # category, moderation flag, PII found, or confidence below threshold).
    # A "supheli" verdict tags the complaint for staff review; never blocks.
    verify_enabled: bool = True
    verify_confidence_threshold: int = 60

    # Duplicate grouping (embeddings + same category + geo radius + time window).
    # Calibrated on bge-m3 via the model bench: hardest true-duplicate pair
    # (PII-prefixed paraphrase) scores 0.687, unrelated pairs stay <= 0.511.
    dedup_similarity_threshold: float = 0.72
    dedup_same_user_threshold: float = 0.70
    dedup_radius_m: int = 300
    dedup_time_window_hours: int = 72

    # Periodic sweep (analysis retries + objection-window auto-close)
    sweep_enabled: bool = True  # tests disable the background loop
    sweep_interval_seconds: int = 60
    analysis_retry_after_seconds: int = 120
    analysis_stuck_after_seconds: int = 600


settings = Settings()
