import { request } from '@/lib/api'
import {
  meSchema,
  resendResponseSchema,
  sessionResponseSchema,
  verifyEmailResponseSchema,
  type SessionResponse,
} from './schemas'

export interface SignupInput {
  firstName: string
  lastName: string
  email: string
}

export const authApi = {
  signup: (body: SignupInput) => request('/auth/signup', { method: 'POST', body, auth: 'none' }),
  verifyEmail: (body: { email: string; code: string }) =>
    request('/auth/email/verify', { method: 'POST', body, auth: 'none', schema: verifyEmailResponseSchema }),
  resendCode: (body: { email: string }) =>
    request('/auth/email/resend', { method: 'POST', body, auth: 'none', schema: resendResponseSchema }),
  setPassword: (setupToken: string, body: { password: string; confirmPassword: string }): Promise<SessionResponse> =>
    request('/auth/password/set', { method: 'POST', body, auth: { token: setupToken }, schema: sessionResponseSchema }),
  login: (body: { email: string; password: string; rememberMe: boolean }): Promise<SessionResponse> =>
    request('/auth/login', { method: 'POST', body, auth: 'none', schema: sessionResponseSchema }),
  forgotPassword: (body: { email: string }) => request('/auth/password/forgot', { method: 'POST', body, auth: 'none' }),
  verifyResetCode: (body: { email: string; code: string }) =>
    request('/auth/password/verify-code', { method: 'POST', body, auth: 'none' }),
  resetPassword: (body: { email: string; newPassword: string }) =>
    request('/auth/password/reset', { method: 'POST', body, auth: 'none' }),
  me: () => request('/auth/me', { schema: meSchema }),
  logout: () => request('/auth/logout', { method: 'POST' }),
}
