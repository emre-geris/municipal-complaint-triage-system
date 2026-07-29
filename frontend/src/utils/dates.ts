/** Locale-aware date helpers shared by tracking / my-complaints / staff screens. */
import type { Locale } from '../i18n/locale'

/** BCP-47 tag per app locale (en-GB keeps the day-first order Turkish uses). */
const DATE_LOCALE: Record<Locale, string> = { tr: 'tr-TR', en: 'en-GB' }

/** Short relative-age units, staff-queue style. */
const AGO_UNITS: Record<Locale, { min: string; hour: string; day: string }> = {
  tr: { min: 'dk', hour: 'sa', day: 'gün' },
  en: { min: 'min', hour: 'h', day: 'd' },
}

/** "28 Haziran 10:15" / "28 June 10:15" — year appended only when it differs from today. */
export function fmtDayTime(iso: string, locale: Locale = 'tr'): string {
  const date = new Date(iso)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  const bcp = DATE_LOCALE[locale]
  const day = date.toLocaleDateString(bcp, {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' as const }),
  })
  const time = date.toLocaleTimeString(bcp, { hour: '2-digit', minute: '2-digit' })
  return `${day} ${time}`
}

/** "12 dk" / "12 min" — age of a record, staff queue style. */
export function fmtAgo(iso: string, locale: Locale = 'tr'): string {
  const minutes = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60_000),
  )
  const units = AGO_UNITS[locale]
  if (minutes < 60) return `${minutes} ${units.min}`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${units.hour}`
  return `${Math.floor(hours / 24)} ${units.day}`
}

/** "28 Haziran" / "28 June" (with year when not the current one) — list rows. */
export function fmtDay(iso: string, locale: Locale = 'tr'): string {
  const date = new Date(iso)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(DATE_LOCALE[locale], {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' as const }),
  })
}
