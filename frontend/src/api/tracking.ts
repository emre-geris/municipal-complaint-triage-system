import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type { Tracking } from './types'

/**
 * Public track-by-reference lookup. The backend accepts 'ŞKT-2026-0001',
 * ASCII 'SKT-...' or bare '2026-0001' and only ever returns masked text.
 */
export function useTracking(reference: string) {
  return useQuery<Tracking>({
    queryKey: ['tracking', reference],
    queryFn: () => api.get<Tracking>(`/tracking/${encodeURIComponent(reference)}`),
    enabled: reference.length > 0,
    staleTime: 30_000,
  })
}
