import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type { PublicStats } from './types'

export function usePublicStats(period: PublicStats['period'] = '30d') {
  return useQuery<PublicStats>({
    queryKey: ['stats', 'public', period],
    queryFn: () => api.get<PublicStats>(`/stats/public?period=${period}`),
    staleTime: 60_000,
  })
}
