import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type { StaffStats } from './types'

/** Komuta Merkezi overview numbers; also feeds the sidebar Triyaj badge. */
export function useStaffStats(period: StaffStats['period'] = '30d') {
  return useQuery<StaffStats>({
    queryKey: ['staff', 'stats', period],
    queryFn: () => api.get<StaffStats>(`/stats/staff?period=${period}`),
    staleTime: 30_000,
  })
}
