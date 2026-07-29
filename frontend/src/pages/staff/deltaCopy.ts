/**
 * Direction-aware KPI delta copy shared by the Genel Bakış and Raporlar
 * KPI cards. "Good" follows the metric's own direction: fewer open
 * complaints, faster resolution, more resolved. Wording mirrors the
 * prototype ("↓ %12 geçen aya göre", "↓ 0,6 gün iyileşme", "↑ %8 artış");
 * the no-prior-data fallback is a derived Turkish copy.
 */
import { formatOneDecimal } from '../../components/ui/CountUp'
import type { TFunction } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'

export type DeltaTone = 'good' | 'bad' | 'muted'

export interface DeltaCopy {
  tone: DeltaTone
  text: string
}

/** Open-complaint delta: fewer open complaints is the good direction. */
export function openDeltaCopy(pct: number | null, t: TFunction): DeltaCopy {
  if (pct === null) return { tone: 'muted', text: t('delta.noPrior') }
  if (pct === 0) return { tone: 'muted', text: t('delta.unchanged') }
  return pct < 0
    ? { tone: 'good', text: t('delta.openDown', { n: Math.abs(pct) }) }
    : { tone: 'bad', text: t('delta.openUp', { n: pct }) }
}

/** Resolution-time delta: faster (negative days) is the good direction. */
export function durationDeltaCopy(
  days: number | null,
  t: TFunction,
  locale: Locale,
): DeltaCopy {
  if (days === null) return { tone: 'muted', text: t('delta.noPrior') }
  if (days === 0) return { tone: 'muted', text: t('delta.unchanged') }
  return days < 0
    ? { tone: 'good', text: t('delta.durImprove', { n: formatOneDecimal(Math.abs(days), locale) }) }
    : { tone: 'bad', text: t('delta.durUp', { n: formatOneDecimal(days, locale) }) }
}

/** Resolved-count delta: more resolved complaints is the good direction. */
export function resolvedDeltaCopy(pct: number | null, t: TFunction): DeltaCopy {
  if (pct === null) return { tone: 'muted', text: t('delta.noPrior') }
  if (pct === 0) return { tone: 'muted', text: t('delta.unchanged') }
  return pct > 0
    ? { tone: 'good', text: t('delta.resolvedUp', { n: pct }) }
    : { tone: 'bad', text: t('delta.resolvedDown', { n: Math.abs(pct) }) }
}
