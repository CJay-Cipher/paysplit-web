import { Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AuthDialog } from '@/features/auth/AuthLayout'
import LandingPage from './LandingPage'

/**
 * The signed-out side of the app. The landing page stays in place and each sign-in screen
 * opens over it as a modal, so moving between the two never reloads the page behind.
 */
export function PublicLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const outlet = useOutlet()
  const open = pathname !== '/'
  // The last screen is kept so the card still has its contents while it fades away.
  const [shown, setShown] = useState({ pathname, outlet })
  if (open && shown.pathname !== pathname) setShown({ pathname, outlet })

  // Fetch the two likeliest screens ahead of time, so the card opens without a pause.
  useEffect(() => {
    void import('@/features/auth/LoginPage')
    void import('@/features/auth/SignupPage')
  }, [])

  return (
    <>
      <LandingPage />
      {/* no Escape on the password step: closing there would mean starting over */}
      <AuthDialog open={open} onClose={pathname === '/signup/password' ? undefined : () => navigate('/')}>
        <Suspense fallback={<div className="h-96" />}>{open ? outlet : shown.outlet}</Suspense>
      </AuthDialog>
    </>
  )
}
