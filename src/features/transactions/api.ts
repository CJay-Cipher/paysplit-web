import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { download, request } from '@/lib/api'
import { listOf } from '@/features/destinations/normalize'
import type { Paged } from '@/features/destinations/api'
import { toTransaction, toTransactionDetailResponse, type Transaction, type TransactionDetail } from './normalize'

const pagination = z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() })
const page = z.object({ data: z.array(z.unknown()), pagination }).passthrough()

export interface TransactionParams {
  page: number
  limit?: number
  type?: 'all' | 'wallet' | 'beneficiary' | 'salary'
  direction?: 'all' | 'in' | 'out'
  status?: string
  search?: string
  from?: string
  to?: string
}

const filtersOf = (p: Omit<TransactionParams, 'page' | 'limit'>) => ({
  type: p.type === 'all' ? undefined : p.type,
  direction: p.direction === 'all' ? undefined : p.direction,
  status: p.status || undefined,
  search: p.search || undefined,
  from: p.from,
  to: p.to,
})

const query = (p: TransactionParams) => ({ page: p.page, limit: p.limit ?? 10, ...filtersOf(p) })

export const useTransactions = (p: TransactionParams) =>
  useQuery({
    queryKey: ['transactions', 'list', p],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<Transaction>> => {
      const res = await request('/transactions', { query: query(p), schema: page })
      return { items: listOf(res.data).map(toTransaction), pagination: res.pagination }
    },
  })

/** Every row for a statement (100 per request, capped so a huge history cannot freeze the page). */
export const STATEMENT_MAX_ROWS = 2000
export const useStatementRows = (filters: Omit<TransactionParams, 'page' | 'limit'>) =>
  useQuery({
    queryKey: ['transactions', 'statement', filters],
    queryFn: async (): Promise<{ items: Transaction[]; total: number }> => {
      const items: Transaction[] = []
      let total = 0
      for (let pageNo = 1; items.length < STATEMENT_MAX_ROWS; pageNo += 1) {
        const res = await request('/transactions', { query: query({ ...filters, page: pageNo, limit: 100 }), schema: page })
        total = res.pagination.total
        items.push(...listOf(res.data).map(toTransaction))
        if (pageNo >= res.pagination.pages) break
      }
      return { items: items.slice(0, STATEMENT_MAX_ROWS), total }
    },
  })

export const useTransaction = (id: string | null) =>
  useQuery({
    queryKey: ['transactions', 'one', id],
    enabled: Boolean(id),
    queryFn: async (): Promise<TransactionDetail> => toTransactionDetailResponse(await request('/transactions/' + id, { schema: z.unknown() })),
  })

/** CSV statement for the same filters (the API caps it at 5,000 rows). */
export async function exportStatement(p: Omit<TransactionParams, 'page' | 'limit'> = {}): Promise<string> {
  const { blob, filename } = await download('/transactions/export', filtersOf(p))
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}
