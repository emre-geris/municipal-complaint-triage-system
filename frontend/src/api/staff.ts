import { useQuery } from '@tanstack/react-query'

import type {
  CategorySlug,
  PrioritySlug,
  StatusSlug,
} from '../domain/taxonomy'
import { api } from './client'
import type { StaffQueue, StaffStats } from './types'

/** 30 s polling keeps the console "CANLI" without SSE (see CLAUDE.md). */
const LIVE_REFETCH_MS = 30_000

/** Komuta Merkezi overview numbers; also feeds the sidebar Triyaj badge. */
export function useStaffStats(period: StaffStats['period'] = '30d') {
  return useQuery<StaffStats>({
    queryKey: ['staff', 'stats', period],
    queryFn: () => api.get<StaffStats>(`/stats/staff?period=${period}`),
    staleTime: 15_000,
    refetchInterval: LIVE_REFETCH_MS,
  })
}

export interface StaffQueueFilters {
  priority?: PrioritySlug
  status?: StatusSlug
  category?: CategorySlug
  q?: string
  moderation?: boolean
}

export function useStaffQueue(filters: StaffQueueFilters = {}) {
  const params = new URLSearchParams()
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.status) params.set('status', filters.status)
  if (filters.category) params.set('category', filters.category)
  if (filters.q) params.set('q', filters.q)
  if (filters.moderation) params.set('moderation', 'true')
  const query = params.toString()

  return useQuery<StaffQueue>({
    queryKey: ['staff', 'queue', filters],
    queryFn: () => api.get<StaffQueue>(`/staff/complaints${query ? `?${query}` : ''}`),
    staleTime: 15_000,
    refetchInterval: LIVE_REFETCH_MS,
  })
}
