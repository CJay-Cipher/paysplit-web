import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Bell, LogOut, Menu, Settings, ShieldAlert, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import { useAuth } from '@/features/auth/auth-context'
import { kycState } from '@/features/kyc/status'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { navLinks } from './nav-links'

interface MobileNavProps {
  unread: number
  onSignOut: () => void
}

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium transition-colors',
    isActive ? 'bg-primary-50 text-action-ink' : 'text-ink-soft hover:bg-gray-50 hover:text-ink',
  )

/**
 * The phone and small-tablet menu, in the logo's place at the left of the header: a panel that
 * slides in from the same side over a dimmed page.
 * Built on the same dialog primitive as the app's modals, so focus stays inside while it is open,
 * Escape and a tap outside close it, and focus goes back to the menu button afterwards.
 */
export function MobileNav({ unread, onSignOut }: MobileNavProps) {
  const { user, onboarding } = useAuth()
  const locked = useIdentityLocked()
  const pending = kycState(onboarding?.kycStatus) === 'pending_review'
  const [open, setOpen] = useState(false)

  // The panel is for small screens only: close it if the window grows to the desktop layout.
  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)')
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const close = () => setOpen(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="-ml-1.5 grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50 md:hidden" aria-label="Open menu">
          <Menu className="size-5" aria-hidden />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[4px] data-[state=closed]:animate-[fade-out_200ms_ease-in_forwards] data-[state=open]:animate-[fade_220ms_ease-out] md:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 flex w-[min(88vw,320px)] flex-col bg-surface shadow-modal outline-none data-[state=closed]:animate-[drawer-out_200ms_ease-in_forwards] data-[state=open]:animate-[drawer-in_260ms_cubic-bezier(0.2,0.7,0.2,1)] md:hidden"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>

          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pl-5 pr-3">
            <Logo />
            <Dialog.Close className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50" aria-label="Close menu">
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="flex items-center gap-3 px-5 py-5">
              <Avatar src={user?.profileImageUrl} firstName={user?.firstName} lastName={user?.lastName} className="size-11 text-sm" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-ink">{user ? `${user.firstName} ${user.lastName}` : ''}</p>
                <p className="truncate text-[13px] text-muted">{user?.email}</p>
              </div>
            </div>

            <nav aria-label="Main" className="px-3">
              <ul className="flex flex-col gap-0.5">
                {navLinks.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink to={to} onClick={close} className={itemClass}>
                      <Icon className="size-5 shrink-0" aria-hidden />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mx-5 my-3 border-t border-line" />

            <ul aria-label="Account" className="flex flex-col gap-0.5 px-3 pb-3">
              <li>
                <NavLink to="/notifications" onClick={close} className={itemClass}>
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
                  <NavLink to="/kyc" onClick={close} className={itemClass}>
                    <ShieldAlert className="size-5 shrink-0" aria-hidden />
                    {pending ? 'Verification status' : 'Verify identity'}
                    {!pending && <span className="ml-auto rounded-full bg-warning-tint px-2 py-0.5 text-xs font-semibold text-warning-ink">Required</span>}
                  </NavLink>
                </li>
              )}
              <li>
                <NavLink to="/settings" onClick={close} className={itemClass}>
                  <Settings className="size-5 shrink-0" aria-hidden />
                  Profile &amp; settings
                </NavLink>
              </li>
            </ul>
          </div>

          <div className="shrink-0 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => {
                close()
                onSignOut()
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-control border border-line text-[15px] font-medium text-danger-ink hover:bg-danger-tint"
            >
              <LogOut className="size-5" aria-hidden /> Sign out
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
