import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import { listOf } from '@/features/destinations/normalize'
import type { Paged } from '@/features/destinations/api'
import { toSplitRun, toSplitRunDetail, type SplitRun, type SplitRunDetail } from './normalize'

const pagination = z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() })
const page = z.object({ data: z.array(z.unknown()), pagination }).passthrough()

// Keys start with 'transactions' so a refresh after money moves also refreshes run history.
export const useSplitRuns = (p: { page: number }) =>
  useQuery({
    queryKey: ['transactions', 'runs', p],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<SplitRun>> => {
      const res = await request('/split-runs', { query: { page: p.page, limit: 10 }, schema: page })
      return { items: listOf(res.data).map(toSplitRun), pagination: res.pagination }
    },
  })

export const splitRunKey = (id: string | null) => ['transactions', 'run', id] as const

export const useSplitRun = (id: string | null) =>
  useQuery({
    queryKey: splitRunKey(id),
    enabled: Boolean(id),
    queryFn: async (): Promise<SplitRunDetail> => toSplitRunDetail(await request('/split-runs/' + id, { schema: z.unknown() })),
  })
