/**
 * Direction-aware KPI delta copy shared by the Genel Bakış and Raporlar
 * KPI cards. "Good" follows the metric's own direction: fewer open
 * complaints, faster resolution, more resolved. Wording mirrors the
 * prototype ("↓ %12 geçen aya göre", "↓ 0,6 gün iyileşme", "↑ %8 artış");
 * the no-prior-data fallback is a derived Turkish copy.
 */
import { formatOneDecimal } from '../../components/ui/CountUp'

export type DeltaTone = 'good' | 'bad' | 'muted'

export interface DeltaCopy {
  tone: DeltaTone
  text: string
}

const NO_PRIOR: DeltaCopy = { tone: 'muted', text: 'önceki dönem verisi yok' }
const UNCHANGED: DeltaCopy = { tone: 'muted', text: 'geçen ay ile aynı' }

/** Open-complaint delta: fewer open complaints is the good direction. */
export function openDeltaCopy(pct: number | null): DeltaCopy {
  if (pct === null) return NO_PRIOR
  if (pct === 0) return UNCHANGED
  return pct < 0
    ? { tone: 'good', text: `↓ %${Math.abs(pct)} geçen aya göre` }
    : { tone: 'bad', text: `↑ %${pct} geçen aya göre` }
}

/** Resolution-time delta: faster (negative days) is the good direction. */
export function durationDeltaCopy(days: number | null): DeltaCopy {
  if (days === null) return NO_PRIOR
  if (days === 0) return UNCHANGED
  return days < 0
    ? { tone: 'good', text: `↓ ${formatOneDecimal(Math.abs(days))} gün iyileşme` }
    : { tone: 'bad', text: `↑ ${formatOneDecimal(days)} gün artış` }
}

/** Resolved-count delta: more resolved complaints is the good direction. */
export function resolvedDeltaCopy(pct: number | null): DeltaCopy {
  if (pct === null) return NO_PRIOR
  if (pct === 0) return UNCHANGED
  return pct > 0
    ? { tone: 'good', text: `↑ %${pct} artış` }
    : { tone: 'bad', text: `↓ %${Math.abs(pct)} azalma` }
}
