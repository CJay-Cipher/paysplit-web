import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Don't retry things a retry can't fix (validation, auth, not found); do retry flaky network/5xx.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.kind === 'http' && error.status < 500) return false
        return failureCount < 2
      },
    },
  },
})
