import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'

const unreadSchema = z.object({ unreadCount: z.number() }).passthrough()

export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => request('/notifications', { query: { limit: 1 }, schema: unreadSchema }),
    select: (d) => d.unreadCount,
    refetchInterval: 60_000,
  })
}

