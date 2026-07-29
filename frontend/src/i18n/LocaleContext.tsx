import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { en } from './dictionaries/en'
import { tr, type TranslationKey } from './dictionaries/tr'
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  readStoredLocale,
  type Locale,
} from './locale'

const DICTIONARIES: Record<Locale, Record<TranslationKey, string>> = { tr, en }

/** Locale-explicit lookup + `{name}` interpolation. Used by the hook-based
 *  translator and by hook-less contexts (e.g. the class ErrorBoundary). */
export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let value = DICTIONARIES[locale][key] ?? DICTIONARIES[DEFAULT_LOCALE][key] ?? key
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.split(`{${name}}`).join(String(replacement))
    }
  }
  return value
}

export type TFunction = (
  key: TranslationKey,
  params?: Record<string, string | number>,
) => string

interface LocaleContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: TFunction
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

/** Provides the active language + translator; persists the choice and keeps
 *  <html lang> in sync for accessibility. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      /* localStorage unavailable — keep the in-memory choice */
    }
  }, [])

  const t = useCallback<TFunction>((key, params) => translate(locale, key, params), [locale])

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used within a LocaleProvider')
  return ctx
}

/** Shortcut for components that only need the translator. */
export function useT(): TFunction {
  return useLocale().t
}
