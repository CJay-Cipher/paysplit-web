import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import type { Paged } from '@/features/destinations/api'
import { toNotifications, type AppNotification } from './normalize'

const pagination = z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() })
const page = z.object({ data: z.array(z.unknown()), pagination, unreadCount: z.number().optional() }).passthrough()

export interface NotificationParams {
  page: number
  unreadOnly: boolean
}

export const useNotifications = (p: NotificationParams) =>
  useQuery({
    queryKey: ['notifications', 'list', p],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<AppNotification> & { unreadCount: number }> => {
      const res = await request('/notifications', { query: { page: p.page, limit: 10, unreadOnly: p.unreadOnly ? true : undefined }, schema: page })
      return { items: toNotifications(res), pagination: res.pagination, unreadCount: res.unreadCount ?? 0 }
    },
  })

// Every key starts with 'notifications', so the bell's unread dot updates too.
export const useMarkRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => request('/notifications/' + id + '/read', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export const useMarkAllRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => request('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}
