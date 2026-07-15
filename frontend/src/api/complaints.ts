import { useMutation, useQueryClient } from '@tanstack/react-query'

import { api } from './client'
import type { Complaint, MediaFileList } from './types'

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
