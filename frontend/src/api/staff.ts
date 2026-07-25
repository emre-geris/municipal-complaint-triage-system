import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'

import type {
  CategorySlug,
  PrioritySlug,
  StatusSlug,
} from '../domain/taxonomy'
import { api } from './client'
import type {
  Complaint,
  StaffComplaintDetail,
  StaffContact,
  StaffQueue,
  StaffStats,
} from './types'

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

export function useStaffComplaint(complaintId: number | null) {
  return useQuery<StaffComplaintDetail>({
    queryKey: ['staff', 'complaint', complaintId],
    queryFn: () =>
      api.get<StaffComplaintDetail>(`/staff/complaints/${complaintId}`),
    enabled: complaintId !== null,
  })
}

/** Staff actions return the fresh detail — cache it and refresh the lists. */
function applyDetail(
  queryClient: QueryClient,
  id: number,
  detail: StaffComplaintDetail,
) {
  queryClient.setQueryData(['staff', 'complaint', id], detail)
  queryClient.invalidateQueries({ queryKey: ['staff', 'queue'] })
  queryClient.invalidateQueries({ queryKey: ['staff', 'stats'] })
}

export function useCategoryOverride() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, category_slug }: { id: number; category_slug: CategorySlug }) =>
      api.patch<StaffComplaintDetail>(`/staff/complaints/${id}/category`, {
        category_slug,
      }),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useSetSecondaryCategories() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      category_slugs,
    }: {
      id: number
      category_slugs: CategorySlug[]
    }) =>
      api.patch<StaffComplaintDetail>(
        `/staff/complaints/${id}/secondary-categories`,
        { category_slugs },
      ),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useRouteToDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<StaffComplaintDetail>(`/staff/complaints/${id}/route`),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useUpdateComplaintStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      status,
      rejection_reason,
    }: {
      id: number
      status: StatusSlug
      rejection_reason?: string
    }) =>
      api.patch<Complaint>(`/staff/complaints/${id}/status`, {
        status,
        rejection_reason,
      }),
    // Status may fan out to group members — refetch everything staff-side
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['staff'] }),
  })
}

/** KVKK-audited reveal; values stay in component state, never in the cache. */
export function useRevealContact() {
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<StaffContact>(`/staff/complaints/${id}/contact-reveal`),
  })
}

export function useClearModeration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<StaffComplaintDetail>(`/staff/complaints/${id}/moderation-clear`),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useConfirmDuplicate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<StaffComplaintDetail>(`/staff/complaints/${id}/duplicate/confirm`),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useSplitDuplicate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<StaffComplaintDetail>(`/staff/complaints/${id}/duplicate/split`),
    onSuccess: (detail, { id }) => applyDetail(queryClient, id, detail),
  })
}

export function useReanalyzeComplaint() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post<Complaint>(`/staff/complaints/${id}/reanalyze`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['staff'] }),
  })
}
