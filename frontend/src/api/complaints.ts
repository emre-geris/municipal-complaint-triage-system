import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from './client'
import type { Complaint, ComplaintEventList, ComplaintList, MediaFileList } from './types'

export interface ComplaintCreateInput {
  text: string
  lat?: number | null
  lon?: number | null
  address?: string | null
  /** Resubmit despite the same-user near-duplicate warning (409) */
  force?: boolean
}

export function useCreateComplaint() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ComplaintCreateInput) =>
      api.post<Complaint>('/complaints', input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export async function uploadPhotos(
  complaintId: number,
  files: File[],
): Promise<MediaFileList> {
  const formData = new FormData()
  for (const file of files) formData.append('files', file)
  return api.postForm<MediaFileList>(`/complaints/${complaintId}/photos`, formData)
}

export function useMyComplaints() {
  return useQuery<ComplaintList>({
    queryKey: ['complaints', 'my'],
    queryFn: () => api.get<ComplaintList>('/complaints/my'),
  })
}

/** Detail-pane data — fetched lazily when a complaint is expanded. */
export function useComplaintEvents(complaintId: number | null) {
  return useQuery<ComplaintEventList>({
    queryKey: ['complaints', complaintId, 'events'],
    queryFn: () => api.get<ComplaintEventList>(`/complaints/${complaintId}/events`),
    enabled: complaintId !== null,
  })
}

export function useComplaintPhotos(complaintId: number | null) {
  return useQuery<MediaFileList>({
    queryKey: ['complaints', complaintId, 'photos'],
    queryFn: () => api.get<MediaFileList>(`/complaints/${complaintId}/photos`),
    enabled: complaintId !== null,
  })
}

export function useRateComplaint(complaintId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rating: number) =>
      api.post<Complaint>(`/complaints/${complaintId}/rating`, { rating }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export function useSubmitObjection(complaintId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) =>
      api.post<Complaint>(`/complaints/${complaintId}/objection`, { note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] })
    },
  })
}
