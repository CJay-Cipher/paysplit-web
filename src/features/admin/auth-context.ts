import { createContext, useContext } from 'react'
import type { AdminProfile } from './types'

export interface AdminAuthState {
  /** 'error' means there is a token but the profile could not be loaded (offline, server trouble) */
  status: 'loading' | 'authenticated' | 'anonymous' | 'error'
  admin: AdminProfile | null
  error: unknown
  startSession: (token: string, remember: boolean) => void
  signOut: () => Promise<void>
  retry: () => void
}

export const AdminAuthContext = createContext<AdminAuthState | null>(null)
export const ADMIN_ME_KEY = ['admin', 'me'] as const

export function useAdminAuth(): AdminAuthState {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>')
  return ctx
}
