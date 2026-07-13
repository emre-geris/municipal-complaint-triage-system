/** Frontend tunables. Backend caps live in backend/app/core/settings.py. */
export const appConfig = {
  /** Live AI preview: debounce after last keystroke before calling /ai/preview */
  previewDebounceMs: 800,
  /** Live AI preview: minimum trimmed length (mirrors backend validation) */
  previewMinLength: 10,
  /** Notifications polling interval (architecture decision: DB + polling) */
  notificationsPollMs: 30_000,
  /** Photo upload limits (mirror backend MEDIA_MAX_FILES / MEDIA_MAX_SIZE_MB) */
  maxPhotoCount: 3,
  maxPhotoSizeMb: 5,
  /** Open-Meteo current weather for Istanbul (free, no key, CORS-enabled) */
  weatherUrl:
    'https://api.open-meteo.com/v1/forecast?latitude=41.01&longitude=28.98&current=temperature_2m,weather_code&timezone=Europe%2FIstanbul',
  weatherRefreshMs: 30 * 60_000,
} as const
