import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { setUnauthorizedHandler } from '@/lib/api'
import { clearToken, getToken, setToken } from '@/lib/session'
import { authApi } from './api'
import { AuthContext, ME_KEY, type AuthState } from './auth-context'
import { tokenOf, type Me, type Onboarding, type SessionResponse } from './schemas'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const hasToken = Boolean(getToken())
  // Not inside the admin dashboard: a stale customer token must not throw an admin out to the customer sign-in.
  const inAdmin = /^\/admin(\/|$)/.test(useLocation().pathname)

  const me = useQuery({ queryKey: ME_KEY, queryFn: authApi.me, enabled: hasToken && !inAdmin, staleTime: 60_000 })

  const startSession = useCallback(
    (response: SessionResponse, remember: boolean) => {
      setToken(tokenOf(response), remember)
      queryClient.setQueryData<Me>(ME_KEY, { user: response.user, onboarding: response.onboarding })
    },
    [queryClient],
  )

  const setOnboarding = useCallback(
    (onboarding: Onboarding) => {
      queryClient.setQueryData<Me | undefined>(ME_KEY, (current) => (current ? { ...current, onboarding } : current))
    },
    [queryClient],
  )

  const endSession = useCallback(() => {
    clearToken()
    queryClient.clear()
  }, [queryClient])

  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Even if the server can't be reached we still sign out locally.
    }
    endSession()
    navigate('/login', { replace: true })
  }, [endSession, navigate])

  // Any 401 from a signed-in request lands here (expired / revoked token).
  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear()
      navigate('/login', { replace: true, state: { expired: true } })
    })
    return () => setUnauthorizedHandler(null)
  }, [navigate, queryClient])

  const value = useMemo<AuthState>(() => {
    const status = !hasToken && !me.data ? 'anonymous' : me.data ? 'authenticated' : me.isError ? 'anonymous' : 'loading'
    return {
      status,
      user: me.data?.user ?? null,
      onboarding: me.data?.onboarding ?? null,
      startSession,
      setOnboarding,
      signOut,
      refresh: me.refetch,
    }
  }, [hasToken, me.data, me.isError, me.refetch, startSession, setOnboarding, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

