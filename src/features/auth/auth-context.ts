import { createContext, useContext } from 'react'
import type { Onboarding, SessionResponse, User } from './schemas'

export interface AuthState {
  status: 'loading' | 'authenticated' | 'anonymous'
  user: User | null
  onboarding: Onboarding | null
  /** Store a freshly issued session (after login / password set). */
  startSession: (response: SessionResponse, remember: boolean) => void
  /** Replace the onboarding block with a newer one returned by any endpoint. */
  setOnboarding: (onboarding: Onboarding) => void
  signOut: () => Promise<void>
  refresh: () => Promise<unknown>
}

export const AuthContext = createContext<AuthState | null>(null)
export const ME_KEY = ['me'] as const

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
