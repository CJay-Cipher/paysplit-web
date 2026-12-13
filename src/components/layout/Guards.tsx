import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '@/components/ui/Feedback'
import { useAuth } from '@/features/auth/auth-context'

function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner label="Loading your account" />
    </div>
  )
}

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Login / signup pages bounce signed-in people straight to the dashboard. */
export function PublicOnly() {
  const { status } = useAuth()
  const { pathname } = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  // Choosing a password signs the person in while this guard is still on screen, so it has to
  // send them on to the welcome itself, or it beats the page's own redirect there.
  if (status === 'authenticated') return <Navigate to={pathname === '/signup/password' ? '/welcome' : '/dashboard'} replace />
  return <Outlet />
}
