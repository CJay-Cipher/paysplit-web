import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request, type RequestOptions } from '@/lib/api'
import { ADMIN_ME_KEY } from './auth-context'
import { toAdminProfile } from './normalize'
import type { AdminProfile } from './types'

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
