import { useEffect, useState } from 'react'

import type { Locale } from '../../i18n/locale'

/** BCP-47 tag used for thousands grouping per app locale. */
const NUMBER_LOCALE: Record<Locale, string> = { tr: 'tr-TR', en: 'en-US' }

/**
 * Number count-up on first render — port of the prototype's data-count
 * animation (1100 ms, cubic ease-out, locale-aware formatting).
 */
export function CountUp({
  value,
  format,
}: {
  value: number
  format: (current: number) => string
}) {
  const [display, setDisplay] = useState(() => format(0))

  useEffect(() => {
    const duration = 1100
    const start = performance.now()
    let frame = 0
    const tick = (time: number) => {
      let progress = Math.min(1, (time - start) / duration)
      progress = 1 - Math.pow(1 - progress, 3)
      setDisplay(format(value * progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <span>{display}</span>
}

export const formatInt = (value: number, locale: Locale = 'tr') =>
  Math.round(value).toLocaleString(NUMBER_LOCALE[locale])

export const formatOneDecimal = (value: number, locale: Locale = 'tr') =>
  locale === 'en' ? value.toFixed(1) : value.toFixed(1).replace('.', ',')
