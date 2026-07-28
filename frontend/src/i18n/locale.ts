/** Supported UI languages. Turkish is the source language / default. */
export const LOCALES = ['tr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'tr'
export const LOCALE_STORAGE_KEY = 'sehir_masasi_dil'

export function isLocale(value: unknown): value is Locale {
  return value === 'tr' || value === 'en'
}

/** Persisted choice wins; otherwise the default. */
export function readStoredLocale(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isLocale(stored)) return stored
  } catch {
    /* localStorage unavailable — fall through to the default */
  }
  return DEFAULT_LOCALE
}
