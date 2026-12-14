import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import { useRefreshAfterChange } from '@/lib/invalidate'
import { isRaw } from '@/lib/loose'
import { useAuth } from '@/features/auth/auth-context'
import { onboardingSchema } from '@/features/auth/schemas'
import { splitRunKey } from '@/features/splits/api'
import { toSplitRunDetail } from '@/features/splits/normalize'
import { toCashFlow, toIncome, toSalaryAccount, toSummary } from './normalize'
import type { CashFlow, DashboardSummary, Income, SalaryAccount } from './types'

const unknownSchema = z.unknown()

export const dashboardKeys = {
  summary: ['dashboard', 'summary'] as const,
  account: ['dashboard', 'salary-account'] as const,
  income: ['dashboard', 'income'] as const,
  cashFlow: (from: string, to: string) => ['dashboard', 'cash-flow', from, to] as const,
}

export const useDashboardSummary = () =>
  useQuery({
    queryKey: dashboardKeys.summary,
    queryFn: async (): Promise<DashboardSummary> => toSummary(await request('/dashboard/summary', { schema: unknownSchema })),
  })

export const useSalaryAccount = () =>
  useQuery({
    queryKey: dashboardKeys.account,
    queryFn: async (): Promise<SalaryAccount> => toSalaryAccount(await request('/salary-account', { schema: unknownSchema })),
  })

export const useIncome = () =>
  useQuery({
    queryKey: dashboardKeys.income,
    queryFn: async (): Promise<Income | null> => toIncome(await request('/setup/income', { schema: unknownSchema })),
  })

export const useCashFlow = (from: string, to: string) =>
  useQuery({
    queryKey: dashboardKeys.cashFlow(from, to),
    // Keep the previous chart on screen while a new range loads (no layout jump)
    placeholderData: (previous) => previous,
    queryFn: async (): Promise<CashFlow> => toCashFlow(await request('/dashboard/cash-flow', { query: { from, to }, schema: unknownSchema })),
  })

export interface IncomeInput {
  employerName: string
  /** Kobo */
  monthlyAmount: number
  paydayDay: number
}

export const useSaveIncome = () => {
  const refresh = useRefreshAfterChange()
  const { setOnboarding } = useAuth()
  return useMutation({
    mutationFn: async (body: IncomeInput): Promise<Income | null> => {
      const raw = await request('/setup/income', { method: 'PUT', body, schema: unknownSchema })
      if (isRaw(raw)) {
        const onboarding = onboardingSchema.safeParse(raw.onboarding)
        if (onboarding.success) setOnboarding(onboarding.data)
      }
      return toIncome(raw)
    },
    onSuccess: async () => {
      await refresh()
    },
  })
}

export const useRunSplit = () => {
  const refresh = useRefreshAfterChange()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => request('/split-runs', { method: 'POST', timeoutMs: 45_000, schema: unknownSchema }),
    onSuccess: async (reply) => {
      await refresh()
      // The reply is the whole run, so the result can show without asking for it again.
      if (isRaw(reply) && Array.isArray(reply.transactions)) {
        const run = toSplitRunDetail(reply)
        if (run.id) qc.setQueryData(splitRunKey(run.id), run)
      }
    },
  })
}

export interface SimulateCreditInput {
  /** Kobo */
  amount: number
  senderName: string
  narration: string
}

/** Demo only (VITE_ENABLE_DEMO): pretends an employer paid into the salary account. */
export const useSimulateCredit = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: (body: SimulateCreditInput) => request('/salary-account/simulate-credit', { method: 'POST', body, schema: unknownSchema }),
    onSuccess: async () => {
      await refresh()
    },
  })
}
