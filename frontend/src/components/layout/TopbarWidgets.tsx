import { useEffect, useState } from 'react'

import { useWeather, type WeatherKind } from '../../api/weather'
import { useLocale, useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import {
  IconCloud,
  IconFog,
  IconPartlyCloudy,
  IconRain,
  IconSnow,
  IconStorm,
  IconSun,
} from '../ui/icons'
import styles from './AppShell.module.css'

const CLOCK_LOCALE: Record<Locale, string> = { tr: 'tr-TR', en: 'en-GB' }

export function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('tr')
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

const WEATHER_ICONS: Record<WeatherKind, typeof IconSun> = {
  sun: IconSun,
  partly: IconPartlyCloudy,
  cloud: IconCloud,
  fog: IconFog,
  rain: IconRain,
  snow: IconSnow,
  storm: IconStorm,
}

export function WeatherChip() {
  const t = useT()
  const { data: weather } = useWeather()
  if (!weather) return null
  const Icon = WEATHER_ICONS[weather.kind]
  const tone =
    weather.kind === 'sun' || weather.kind === 'partly'
      ? styles.weatherSun
      : styles.weatherCool
  return (
    <div className={`topbar-meta ${styles.weatherChip}`}>
      <Icon size={22} className={tone} style={{ flex: 'none' }} />
      <div style={{ lineHeight: 1.15 }}>
        <div className={styles.weatherTemp}>{weather.temperature}°C</div>
        <div className={styles.weatherLabel}>{t(weather.labelKey)}</div>
      </div>
    </div>
  )
}

export function Clock() {
  const { locale } = useLocale()
  const bcp = CLOCK_LOCALE[locale]
  const now = useClock()
  const date = now.toLocaleDateString(bcp, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const weekday = now.toLocaleDateString(bcp, { weekday: 'short' })
  const time = now.toLocaleTimeString(bcp, { hour: '2-digit', minute: '2-digit' })
  return (
    <div className={`topbar-meta ${styles.clock}`}>
      <div className={styles.clockDate}>
        {date}, {weekday}
      </div>
      <div className={styles.clockTime}>{time}</div>
    </div>
  )
}
