import { Bell, Settings, ShieldAlert } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import { kycState } from '@/features/kyc/status'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { NavDrawer } from './NavDrawer'
import { drawerLinkClass, navLinks } from './nav-links'

interface MobileNavProps {
  unread: number
  onSignOut: () => void
}

/** The customer app's phone menu: its pages, then notifications, verification and settings. */
export function MobileNav({ unread, onSignOut }: MobileNavProps) {
  const { user, onboarding } = useAuth()
  const locked = useIdentityLocked()
  const pending = kycState(onboarding?.kycStatus) === 'pending_review'

  return (
    <NavDrawer links={navLinks} person={user} onSignOut={onSignOut}>
      {(close) => (
        <>
          <li>
            <NavLink to="/notifications" onClick={close} className={drawerLinkClass}>
              <Bell className="size-5 shrink-0" aria-hidden />
              Notifications
              {unread > 0 && (
                <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-danger-ink px-1.5 text-xs font-semibold text-white">
                  {unread > 99 ? '99+' : unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </NavLink>
          </li>
          {locked && (
            <li>
              <NavLink to="/kyc" onClick={close} className={drawerLinkClass}>
                <ShieldAlert className="size-5 shrink-0" aria-hidden />
                {pending ? 'Verification status' : 'Verify identity'}
                {!pending && <span className="ml-auto rounded-full bg-warning-tint px-2 py-0.5 text-xs font-semibold text-warning-ink">Required</span>}
              </NavLink>
            </li>
          )}
          <li>
            <NavLink to="/settings" onClick={close} className={drawerLinkClass}>
              <Settings className="size-5 shrink-0" aria-hidden />
              Profile &amp; settings
            </NavLink>
          </li>
        </>
      )}
    </NavDrawer>
  )
}
