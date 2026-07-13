import { QueryClient } from '@tanstack/react-query'

import { ApiError } from './client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // Client errors (4xx) are final; retry transient/server errors once
        if (error instanceof ApiError && error.status < 500) return false
        return failureCount < 1
      },
    },
  },
})
