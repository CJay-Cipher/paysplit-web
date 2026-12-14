import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { setAdminRefusedHandler } from '@/lib/api'
import { clearAdminToken, getAdminToken, setAdminToken } from '@/lib/session'
import { adminAuthApi } from './api'
import { ADMIN_ME_KEY, AdminAuthContext, type AdminAuthState } from './auth-context'

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const hasToken = Boolean(getAdminToken())

  const me = useQuery({ queryKey: ADMIN_ME_KEY, queryFn: adminAuthApi.me, enabled: hasToken, staleTime: 60_000 })

  // Everything fetched as an admin goes when the admin session does.
  const endSession = useCallback(() => {
    clearAdminToken()
    queryClient.removeQueries({ queryKey: ['admin'] })
  }, [queryClient])

  const startSession = useCallback(
    (token: string, remember: boolean) => {
      queryClient.removeQueries({ queryKey: ['admin'] })
      setAdminToken(token, remember)
    },
    [queryClient],
  )

  const signOut = useCallback(async () => {
    try {
      await adminAuthApi.logout()
    } catch {
      // Even if the server can't be reached we still sign out locally.
    }
    endSession()
    navigate('/admin/login', { replace: true })
  }, [endSession, navigate])

  useEffect(() => {
    setAdminRefusedHandler((status) => {
      endSession()
      navigate('/admin/login', { replace: true, state: status === 403 ? { denied: true } : { expired: true } })
    })
    return () => setAdminRefusedHandler(null)
  }, [endSession, navigate])

  const { data, error, isError, refetch } = me
  const value = useMemo<AdminAuthState>(
    () => ({
      status: !hasToken ? 'anonymous' : data ? 'authenticated' : isError ? 'error' : 'loading',
      admin: hasToken ? (data ?? null) : null,
      error,
      startSession,
      signOut,
      retry: () => void refetch(),
    }),
    [hasToken, data, error, isError, refetch, startSession, signOut],
  )

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
