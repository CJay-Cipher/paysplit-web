import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request, type RequestOptions } from '@/lib/api'
import type { Paged } from '@/features/destinations/api'
import { toRule } from '@/features/rules/normalize'
import type { SplitRule } from '@/features/rules/types'
import { ADMIN_ME_KEY } from './auth-context'
import { toAdminProfile, toAdminUser, toOverview, toPaged, toSalaryPayment, toSalaryPaymentDetail } from './normalize'
import type { AdminProfile, AdminUser, Overview, SalaryPayment, SalaryPaymentDetail } from './types'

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

/** The rules that would run if a salary reached this person, in the order they run. */
export const useActiveRules = (userId: string | null) =>
  useQuery({
    queryKey: ['admin', 'user', userId, 'rules', 'active'],
    enabled: Boolean(userId),
    queryFn: async (): Promise<SplitRule[]> => {
      const reply = await adminRequest(`/users/${encodeURIComponent(userId ?? '')}/split-rules`, { query: { page: 1, limit: 100, status: 'active' }, schema: unknown })
      return toPaged(reply, toRule, { page: 1, limit: 100 })
        .items.filter((rule) => rule.status === 'active')
        .sort((a, b) => a.priority - b.priority)
    },
  })
