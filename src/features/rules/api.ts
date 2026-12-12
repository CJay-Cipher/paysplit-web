import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import { useRefreshAfterChange } from '@/lib/invalidate'
import { isRaw } from '@/lib/loose'
import { listOf } from '@/features/destinations/normalize'
import type { Paged } from '@/features/destinations/api'
import { toRule, toRuleFromResponse, toSummary } from './normalize'
import type { DestinationKind, RuleMethod, RuleStatus, RuleSummary, SplitRule } from './types'

const pagination = z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() })
const page = z.object({ data: z.array(z.unknown()), pagination }).passthrough()
const unknownSchema = z.unknown()

export const ruleKeys = {
  summary: ['rules', 'summary'] as const,
  list: (p: object) => ['rules', 'list', p] as const,
  all: ['rules', 'all'] as const,
  one: (id: string) => ['rules', id] as const,
}

export const useRuleSummary = () =>
  useQuery({
    queryKey: ruleKeys.summary,
    queryFn: async (): Promise<RuleSummary> => toSummary(await request('/split-rules/summary', { schema: unknownSchema })),
  })

export interface RuleParams {
  page: number
  status?: 'all' | 'active' | 'paused'
  search?: string
}

export const useRules = (p: RuleParams) =>
  useQuery({
    queryKey: ruleKeys.list(p),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<SplitRule>> => {
      const res = await request('/split-rules', { query: { page: p.page, limit: 8, status: p.status, search: p.search || undefined }, schema: page })
      return { items: listOf(res.data).map(toRule), pagination: res.pagination }
    },
  })

/** Every rule (up to 100): needed to know which destinations already have a rule and what priority is free. */
export const useAllRules = () =>
  useQuery({
    queryKey: ruleKeys.all,
    queryFn: async (): Promise<SplitRule[]> => {
      const res = await request('/split-rules', { query: { page: 1, limit: 100, status: 'all' }, schema: page })
      return listOf(res.data).map(toRule)
    },
  })

export const useRule = (id: string | null) =>
  useQuery({
    queryKey: ruleKeys.one(id ?? ''),
    enabled: Boolean(id),
    queryFn: async (): Promise<SplitRule> => {
      const raw = await request('/split-rules/' + id, { schema: unknownSchema })
      return isRaw(raw) ? toRuleFromResponse(raw) : toRule({})
    },
  })

export interface RuleInput {
  name: string
  priority: number
  destinationType: DestinationKind
  walletId?: string
  beneficiaryId?: string
  method: RuleMethod
  value: number
  status?: RuleStatus
}

export const useCreateRule = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: async (body: RuleInput): Promise<SplitRule> => toRuleFromResponse(await request('/split-rules', { method: 'POST', body, schema: unknownSchema })),
    onSuccess: refresh,
  })
}

export const useUpdateRule = (id: string) => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (body: Partial<RuleInput>) => request('/split-rules/' + id, { method: 'PATCH', body }), onSuccess: refresh })
}

/** Pause / activate straight from the table. */
export const useSetRuleStatus = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: RuleStatus }) => request('/split-rules/' + id, { method: 'PATCH', body: { status } }),
    onSuccess: refresh,
  })
}

export const useDeleteRule = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (id: string) => request('/split-rules/' + id, { method: 'DELETE' }), onSuccess: refresh })
}
