import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import { ME_KEY } from '@/features/auth/auth-context'
import { isRaw, str } from '@/lib/loose'
import { listOf, toActivity, toBeneficiary, toWallet } from './normalize'
import { FALLBACK_ACCENTS, type AccentColor, type ActivityItem, type Bank, type Beneficiary, type Category, type Wallet } from './types'

const pagination = z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() })
const page = z.object({ data: z.array(z.unknown()), pagination }).passthrough()
export type PageInfo = z.infer<typeof pagination>
export interface Paged<T> {
  items: T[]
  pagination: PageInfo
}

const unknownSchema = z.unknown()

/* ------------------------------------------------------------------ reference data */

export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    staleTime: Infinity,
    queryFn: async (): Promise<Category[]> => {
      const rows = listOf(await request('/categories', { auth: 'none', schema: unknownSchema }))
      return rows.flatMap((r) => {
        const id = str(r, 'id')
        const name = str(r, 'name')
        return id && name ? [{ id, name, slug: str(r, 'slug') ?? undefined }] : []
      })
    },
  })

export const useBanks = () =>
  useQuery({
    queryKey: ['banks'],
    staleTime: Infinity,
    queryFn: async (): Promise<Bank[]> => {
      const rows = listOf(await request('/banks', { schema: unknownSchema }))
      return rows
        .flatMap((r) => {
          const code = str(r, 'code')
          const name = str(r, 'name')
          return code && name ? [{ code, name }] : []
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    },
  })

export const useAccentColors = () =>
  useQuery({
    queryKey: ['accent-colors'],
    staleTime: Infinity,
    queryFn: async (): Promise<AccentColor[]> => {
      const rows = listOf(await request('/wallets/accent-colors', { schema: unknownSchema }))
      const parsed = rows.flatMap((r) => {
        const key = str(r, 'key')
        const hex = str(r, 'hex')
        return key && hex ? [{ key, hex }] : []
      })
      return parsed.length ? parsed : FALLBACK_ACCENTS
    },
    placeholderData: FALLBACK_ACCENTS,
  })

/* ------------------------------------------------------------------ wallets */

export const walletKeys = {
  all: ['wallets'] as const,
  one: (id: string) => ['wallets', id] as const,
  activity: (p: object) => ['wallet-activity', p] as const,
  history: (id: string, p: object) => ['wallets', id, 'history', p] as const,
}

export const useWallets = () =>
  useQuery({
    queryKey: walletKeys.all,
    queryFn: async (): Promise<Wallet[]> => listOf(await request('/wallets', { schema: unknownSchema })).map(toWallet),
  })

export const useWallet = (id: string) =>
  useQuery({
    queryKey: walletKeys.one(id),
    queryFn: async (): Promise<Wallet> => {
      const raw = await request('/wallets/' + id, { schema: unknownSchema })
      return toWallet(isRaw(raw) ? (isRaw(raw.wallet) ? raw.wallet : raw) : {})
    },
  })

async function pagedActivity(path: string, query: Record<string, string | number | undefined>): Promise<Paged<ActivityItem>> {
  const res = await request(path, { query, schema: page })
  return { items: listOf(res.data).map(toActivity), pagination: res.pagination }
}

export interface ActivityParams {
  page: number
  direction?: 'all' | 'in' | 'out'
  search?: string
}
export const useWalletActivity = (p: ActivityParams) =>
  useQuery({
    queryKey: walletKeys.activity(p),
    placeholderData: keepPreviousData,
    queryFn: () => pagedActivity('/wallets/activity', { page: p.page, limit: 8, direction: p.direction, search: p.search || undefined }),
  })

export interface HistoryParams {
  page: number
  filter?: 'all' | 'allocated' | 'moved'
  search?: string
}
export const useWalletHistory = (id: string, p: HistoryParams) =>
  useQuery({
    queryKey: walletKeys.history(id, p),
    placeholderData: keepPreviousData,
    queryFn: () => pagedActivity(`/wallets/${id}/transactions`, { page: p.page, limit: 8, filter: p.filter, search: p.search || undefined }),
  })

export interface WalletInput {
  name: string
  categoryId: string
  accentColor: string
  /** Kobo; null means "No targeted amount" */
  targetAmount: number | null
}

/** Anything that changes money or destinations can change dashboard figures and onboarding progress. */
function useRefreshAfterChange() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['wallets'] }),
      qc.invalidateQueries({ queryKey: ['wallet-activity'] }),
      qc.invalidateQueries({ queryKey: ['beneficiaries'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
      qc.invalidateQueries({ queryKey: ME_KEY }),
    ])
}

export const useCreateWallet = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: async (body: WalletInput): Promise<Wallet> => {
      const raw = await request('/wallets', { method: 'POST', body, schema: unknownSchema })
      return toWallet(isRaw(raw) ? (isRaw(raw.wallet) ? raw.wallet : raw) : {})
    },
    onSuccess: refresh,
  })
}

export const useUpdateWallet = (id: string) => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (body: Partial<WalletInput>) => request('/wallets/' + id, { method: 'PATCH', body }), onSuccess: refresh })
}

export const useDeleteWallet = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (id: string) => request('/wallets/' + id, { method: 'DELETE' }), onSuccess: refresh })
}

export const useMoveMoney = (id: string) => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (amount: number) => request(`/wallets/${id}/move`, { method: 'POST', body: { amount } }), onSuccess: refresh })
}

/* ------------------------------------------------------------------ beneficiaries */

export const beneficiaryKeys = {
  list: (p: object) => ['beneficiaries', 'list', p] as const,
  one: (id: string) => ['beneficiaries', id] as const,
  history: (id: string, p: object) => ['beneficiaries', id, 'history', p] as const,
}

export interface BeneficiaryParams {
  page: number
  status?: 'all' | 'active' | 'paused'
  search?: string
}

export const useBeneficiaries = (p: BeneficiaryParams) =>
  useQuery({
    queryKey: beneficiaryKeys.list(p),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<Beneficiary>> => {
      const res = await request('/beneficiaries', { query: { page: p.page, limit: 8, status: p.status, search: p.search || undefined }, schema: page })
      return { items: listOf(res.data).map(toBeneficiary), pagination: res.pagination }
    },
  })

export const useBeneficiary = (id: string) =>
  useQuery({
    queryKey: beneficiaryKeys.one(id),
    queryFn: async (): Promise<Beneficiary> => {
      const raw = await request('/beneficiaries/' + id, { schema: unknownSchema })
      return toBeneficiary(isRaw(raw) ? (isRaw(raw.beneficiary) ? raw.beneficiary : raw) : {})
    },
  })

export const useBeneficiaryHistory = (id: string, p: { page: number; search?: string }) =>
  useQuery({
    queryKey: beneficiaryKeys.history(id, p),
    placeholderData: keepPreviousData,
    queryFn: () => pagedActivity(`/beneficiaries/${id}/transactions`, { page: p.page, limit: 8, search: p.search || undefined }),
  })

/** Looks up the account holder's name. Runs only once there are exactly 10 digits and a bank. */
export const useResolveAccount = (bankCode: string, accountNumber: string) =>
  useQuery({
    queryKey: ['resolve-account', bankCode, accountNumber],
    enabled: Boolean(bankCode) && /^\d{10}$/.test(accountNumber),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async (): Promise<string> => {
      const raw = await request('/beneficiaries/resolve', { method: 'POST', body: { bankCode, accountNumber }, schema: unknownSchema })
      const name = isRaw(raw) ? str(raw, 'accountName', 'name', 'account_name') : null
      if (!name) throw new Error('No account name returned')
      return name
    },
  })

export interface BeneficiaryInput {
  bankCode: string
  accountNumber: string
  categoryId: string
  narration?: string
}

export const useCreateBeneficiary = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: async (body: BeneficiaryInput): Promise<Beneficiary> => {
      const raw = await request('/beneficiaries', { method: 'POST', body, schema: unknownSchema })
      return toBeneficiary(isRaw(raw) ? (isRaw(raw.beneficiary) ? raw.beneficiary : raw) : {})
    },
    onSuccess: refresh,
  })
}

export const useUpdateBeneficiary = (id: string) => {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: (body: { categoryId?: string; narration?: string; status?: 'active' | 'paused' }) =>
      request('/beneficiaries/' + id, { method: 'PATCH', body }),
    onSuccess: refresh,
  })
}

export const useDeleteBeneficiary = () => {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: (id: string) => request('/beneficiaries/' + id, { method: 'DELETE' }), onSuccess: refresh })
}
