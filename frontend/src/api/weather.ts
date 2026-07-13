/** Live Istanbul weather for the topbar chip (Open-Meteo, free, no key). */
import { useQuery } from '@tanstack/react-query'

import { appConfig } from '../config/appConfig'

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
  label: string
  kind: WeatherKind
}

/** WMO weather codes → Turkish label + icon family */
function describe(code: number): { label: string; kind: WeatherKind } {
  if (code === 0) return { label: 'Açık', kind: 'sun' }
  if (code === 1 || code === 2) return { label: 'Parçalı bulutlu', kind: 'partly' }
  if (code === 3) return { label: 'Kapalı', kind: 'cloud' }
  if (code === 45 || code === 48) return { label: 'Sisli', kind: 'fog' }
  if (code >= 51 && code <= 57) return { label: 'Çisenti', kind: 'rain' }
  if (code >= 61 && code <= 67) return { label: 'Yağmurlu', kind: 'rain' }
  if (code >= 71 && code <= 77) return { label: 'Karlı', kind: 'snow' }
  if (code >= 80 && code <= 82) return { label: 'Sağanak', kind: 'rain' }
  if (code === 85 || code === 86) return { label: 'Kar sağanağı', kind: 'snow' }
  if (code >= 95) return { label: 'Fırtına', kind: 'storm' }
  return { label: 'Bulutlu', kind: 'cloud' }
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
      const { label, kind } = describe(data.current.weather_code)
      return { temperature: Math.round(data.current.temperature_2m), label, kind }
    },
    staleTime: appConfig.weatherRefreshMs,
    refetchInterval: appConfig.weatherRefreshMs,
    retry: 1,
  })
}
