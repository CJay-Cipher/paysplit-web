import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request, type RequestOptions } from '@/lib/api'
import type { Paged } from '@/features/destinations/api'
import { listOf, toActivity, toBeneficiary, toWallet } from '@/features/destinations/normalize'
import type { ActivityItem, Beneficiary, Wallet } from '@/features/destinations/types'
import { toRule } from '@/features/rules/normalize'
import type { SplitRule } from '@/features/rules/types'
import { toTransaction, type Transaction } from '@/features/transactions/normalize'
import { isRaw, type Raw } from '@/lib/loose'
import { ADMIN_ME_KEY } from './auth-context'
import { toAdminProfile, toAdminTransaction, toAdminUser, toOverview, toPaged, toSalaryPayment, toSalaryPaymentDetail, toVerification } from './normalize'
import type { AdminProfile, AdminTransactionDetail, AdminUser, Overview, SalaryPayment, SalaryPaymentDetail, Verification } from './types'

/** Every admin request carries the admin token, never the customer one. */
export const adminRequest = <T = unknown>(path: string, opts: RequestOptions<T> = {}) => request<T>(`/admin${path}`, { auth: 'admin', ...opts })

const loginSchema = z
  .object({ accessToken: z.string().optional(), token: z.string().optional(), access_token: z.string().optional() })
  .passthrough()
  .refine((v) => Boolean(v.accessToken ?? v.token ?? v.access_token), { message: 'No token in response' })

export const adminAuthApi = {
  /** Resolves to the access token. A customer account gets the same "Invalid email or password" as a wrong one. */
  login: async (body: { email: string; password: string; rememberMe: boolean }): Promise<string> => {
    const reply = await request('/admin/auth/login', { method: 'POST', body, auth: 'none', schema: loginSchema })
    return (reply.accessToken ?? reply.token ?? reply.access_token) as string
  },
  me: async (): Promise<AdminProfile> => toAdminProfile(await adminRequest('/me', { schema: z.unknown() })),
  logout: () => request('/auth/logout', { method: 'POST', auth: 'admin', keepSessionOn401: true }),
}

export interface AdminProfileInput {
  firstName: string
  lastName: string
  phoneNumber?: string
}

export const useUpdateAdminProfile = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: AdminProfileInput) => adminRequest('/me', { method: 'PATCH', body }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ADMIN_ME_KEY })
    },
  })
}

const unknown = z.unknown()

export const useOverview = () =>
  useQuery({ queryKey: ['admin', 'overview'], queryFn: async (): Promise<Overview> => toOverview(await adminRequest('/overview', { schema: unknown })) })

export interface UsersParams {
  page: number
  limit?: number
  search?: string
  verification?: 'all' | 'verified' | 'unverified'
}

export const useAdminUsers = ({ page, limit = 10, search, verification }: UsersParams, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'users', { page, limit, search, verification }],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<AdminUser>> => {
      const query = { page, limit, search, verification: verification === 'all' ? undefined : verification }
      return toPaged(await adminRequest('/users', { query, schema: unknown }), toAdminUser, { page, limit })
    },
  })

export interface PaymentsParams {
  page: number
  limit?: number
  search?: string
  status?: string
  userId?: string
  from?: string
  to?: string
}

export const useSalaryPayments = ({ page, limit = 10, search, status, userId, from, to }: PaymentsParams) =>
  useQuery({
    queryKey: ['admin', 'payments', { page, limit, search, status, userId, from, to }],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<SalaryPayment>> => {
      const query = { page, limit, search, status, userId, from, to }
      return toPaged(await adminRequest('/salary-payments', { query, schema: unknown }), toSalaryPayment, { page, limit })
    },
  })

export const useSalaryPayment = (reference: string | null) =>
  useQuery({
    queryKey: ['admin', 'payment', reference],
    enabled: Boolean(reference),
    queryFn: async (): Promise<SalaryPaymentDetail> => toSalaryPaymentDetail(await adminRequest(`/salary-payments/${encodeURIComponent(reference ?? '')}`, { schema: unknown })),
  })

/** All of a person's rules (up to 100) in the order they run. One request serves every place that needs them. */
const everyRule = (userId: string | null) => ({
  queryKey: ['admin', 'user', userId, 'rules'],
  enabled: Boolean(userId),
  queryFn: async (): Promise<SplitRule[]> => {
    const reply = await adminRequest(`/users/${encodeURIComponent(userId ?? '')}/split-rules`, { query: { page: 1, limit: 100, status: 'all' }, schema: unknown })
    return toPaged(reply, toRule, { page: 1, limit: 100 }).items.sort((a, b) => a.priority - b.priority)
  },
})

export const useEveryRule = (userId: string) => useQuery(everyRule(userId))

const activeOnly = (rules: SplitRule[]) => rules.filter((rule) => rule.status === 'active')

/** The rules that would run if a salary reached this person. */
export const useActiveRules = (userId: string | null) => useQuery({ ...everyRule(userId), select: activeOnly })

/* ------------------------------------------------------------------ one person */

const of = (userId: string, rest = '') => `/users/${encodeURIComponent(userId)}${rest}`

/** A page of one of a person's lists. Every key starts the same way, so it can be refreshed together. */
function usePersonList<T>(userId: string, name: string, map: (raw: Raw) => T, query: Record<string, string | number | undefined> & { page: number; limit: number }) {
  return useQuery({
    queryKey: ['admin', 'user', userId, name, query],
    // Keeps the rows on screen while the next page loads. The shell remounts the page for each person.
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Paged<T>> => toPaged(await adminRequest(of(userId, `/${name}`), { query, schema: unknown }), map, query),
  })
}

export const useAdminUser = (userId: string) =>
  useQuery({
    queryKey: ['admin', 'user', userId],
    queryFn: async (): Promise<AdminUser> => {
      const reply = await adminRequest(of(userId), { schema: unknown })
      const raw: Raw = isRaw(reply) ? (isRaw(reply.data) ? reply.data : reply) : {}
      return toAdminUser(raw)
    },
  })

export const useAdminVerification = (userId: string) =>
  useQuery({ queryKey: ['admin', 'user', userId, 'verification'], queryFn: async (): Promise<Verification> => toVerification(await adminRequest(of(userId, '/verification'), { schema: unknown })) })

export const useAdminTransactions = (userId: string, p: { page: number; type: 'all' | 'wallet' | 'beneficiary' | 'salary'; search: string }) =>
  usePersonList<Transaction>(userId, 'transactions', toTransaction, { page: p.page, limit: 10, type: p.type === 'all' ? undefined : p.type, search: p.search || undefined })

export const useAdminTransaction = (userId: string, reference: string | null) =>
  useQuery({
    queryKey: ['admin', 'user', userId, 'transaction', reference],
    enabled: Boolean(reference),
    queryFn: async (): Promise<AdminTransactionDetail> => toAdminTransaction(await adminRequest(of(userId, `/transactions/${encodeURIComponent(reference ?? '')}`), { schema: unknown })),
  })

export const useAdminRules = (userId: string, p: { page: number; status: 'all' | 'active' | 'paused'; search: string }) =>
  usePersonList<SplitRule>(userId, 'split-rules', toRule, { page: p.page, limit: 8, status: p.status, search: p.search || undefined })

export const useAdminWallets = (userId: string) =>
  useQuery({
    queryKey: ['admin', 'user', userId, 'wallets'],
    queryFn: async (): Promise<Wallet[]> => {
      const reply = await adminRequest(of(userId, '/wallets'), { schema: unknown })
      return listOf(isRaw(reply) && Array.isArray(reply.wallets) ? reply.wallets : reply).map(toWallet)
    },
  })

export const useAdminWalletActivity = (userId: string, p: { page: number; direction: 'all' | 'in' | 'out'; search: string }) =>
  usePersonList<ActivityItem>(userId, 'wallets/activity', toActivity, { page: p.page, limit: 8, direction: p.direction, search: p.search || undefined })

export const useAdminBeneficiaries = (userId: string, p: { page: number; limit?: number; status: 'all' | 'active' | 'paused'; search: string }) =>
  usePersonList<Beneficiary>(userId, 'beneficiaries', toBeneficiary, { page: p.page, limit: p.limit ?? 8, status: p.status, search: p.search || undefined })
