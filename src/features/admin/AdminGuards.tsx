import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ErrorState, Spinner } from '@/components/ui/Feedback'
import { useAdminAuth } from './auth-context'

function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner label="Loading the admin dashboard" />
    </div>
  )
}

export function RequireAdmin() {
  const { status, error, retry, signOut } = useAdminAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'anonymous') return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />
  if (status === 'error') {
    return (
      <main id="main" className="grid min-h-dvh place-content-center justify-items-center px-6">
        <ErrorState error={error} title="We couldn't open the admin dashboard" onRetry={retry} className="pb-3" />
        <Button variant="ghost" onClick={() => void signOut()}>
          Sign out
        </Button>
      </main>
    )
  }
  return <Outlet />
}

/** Sign-in and reset pages send a signed-in admin on to the dashboard. */
export function AdminPublicOnly() {
  const { status } = useAdminAuth()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'authenticated') return <Navigate to="/admin/overview" replace />
  return <Outlet />
}
