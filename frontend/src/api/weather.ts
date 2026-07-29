/** Live Istanbul weather for the topbar chip (Open-Meteo, free, no key). */
import { useQuery } from '@tanstack/react-query'

import { appConfig } from '../config/appConfig'
import type { TranslationKey } from '../i18n/dictionaries/tr'

export type WeatherKind =
  | 'sun'
  | 'partly'
  | 'cloud'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm'

export interface Weather {
  temperature: number
  /** Condition translation key; the chip resolves it in the active locale. */
  labelKey: TranslationKey
  kind: WeatherKind
}

/** WMO weather codes → condition translation key + icon family */
function describe(code: number): { labelKey: TranslationKey; kind: WeatherKind } {
  if (code === 0) return { labelKey: 'wx.clear', kind: 'sun' }
  if (code === 1 || code === 2) return { labelKey: 'wx.partly', kind: 'partly' }
  if (code === 3) return { labelKey: 'wx.overcast', kind: 'cloud' }
  if (code === 45 || code === 48) return { labelKey: 'wx.fog', kind: 'fog' }
  if (code >= 51 && code <= 57) return { labelKey: 'wx.drizzle', kind: 'rain' }
  if (code >= 61 && code <= 67) return { labelKey: 'wx.rain', kind: 'rain' }
  if (code >= 71 && code <= 77) return { labelKey: 'wx.snow', kind: 'snow' }
  if (code >= 80 && code <= 82) return { labelKey: 'wx.showers', kind: 'rain' }
  if (code === 85 || code === 86) return { labelKey: 'wx.snowShowers', kind: 'snow' }
  if (code >= 95) return { labelKey: 'wx.storm', kind: 'storm' }
  return { labelKey: 'wx.cloudy', kind: 'cloud' }
}

interface OpenMeteoResponse {
  current: { temperature_2m: number; weather_code: number }
}

export function useWeather() {
  return useQuery<Weather>({
    queryKey: ['weather'],
    queryFn: async () => {
      const response = await fetch(appConfig.weatherUrl)
      if (!response.ok) throw new Error(`open-meteo ${response.status}`)
      const data = (await response.json()) as OpenMeteoResponse
      const { labelKey, kind } = describe(data.current.weather_code)
      return { temperature: Math.round(data.current.temperature_2m), labelKey, kind }
    },
    staleTime: appConfig.weatherRefreshMs,
    refetchInterval: appConfig.weatherRefreshMs,
    retry: 1,
  })
}
