import { Suspense, useEffect, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '@/components/layout/BottomNav'
import { NavDrawer } from '@/components/layout/NavDrawer'
import { headerLinkClass } from '@/components/layout/nav-links'
import { SignOutDialog } from '@/components/layout/SignOutDialog'
import { Avatar } from '@/components/ui/Avatar'
import { Spinner } from '@/components/ui/Feedback'
import { AdminAccountPanel } from './AdminAccountPanel'
import { AdminBadge, AdminLogo } from './AdminLogo'
import { AdminSearch } from './AdminSearch'
import { useAdminAuth } from './auth-context'
import { adminLinks } from './nav'

/** The admin dashboard's frame: the customer app's header, menu and tab bar, with admin pages. */
export function AdminShell() {
  const { admin, signOut } = useAdminAuth()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Not on top of another dialog.
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k' || document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      setSearchOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-dvh bg-page">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 shadow-[0_8px_24px_-18px_rgb(16_40_80/0.35)] backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-[1440px] items-center justify-between gap-4 px-3 sm:px-5 md:grid md:h-14 md:grid-cols-[1fr_auto_1fr] lg:px-6">
          <div className="flex items-center gap-1.5 justify-self-start">
            <NavDrawer links={adminLinks} person={admin} badge={<AdminBadge />} onSignOut={() => setSignOutOpen(true)} />
            <AdminBadge className="md:hidden" />
            {/* Named by what it shows, "Paysplit Admin", so voice control can say it; "overview" says where it goes. */}
            <Link to="/admin/overview" className="hidden md:block">
              <AdminLogo />
              <span className="sr-only"> overview</span>
            </Link>
          </div>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {adminLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className={headerLinkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2 md:justify-self-end">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K"
              title="Search (Ctrl K)"
              className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50"
            >
              <Search className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-haspopup="dialog"
              className="grid size-10 place-items-center rounded-full hover:bg-gray-50 lg:flex lg:w-auto lg:gap-2 lg:border lg:border-line lg:bg-surface lg:pl-1 lg:pr-2.5"
            >
              <Avatar src={admin?.profileImageUrl} firstName={admin?.firstName} lastName={admin?.lastName} className="size-8 text-xs" />
              <span aria-hidden className="hidden max-w-[10ch] truncate text-sm font-medium lg:block">
                {admin?.firstName}
              </span>
              <ChevronDown className="hidden size-4 text-muted lg:block" aria-hidden />
              <span className="sr-only">{admin?.firstName ? `${admin.firstName}, your account` : 'Your account'}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1440px] px-3 pb-28 pt-4 sm:px-5 sm:pt-6 md:pb-16 lg:px-6">
        <div key={pathname} className="page-enter">
          {/* Centred on the screen, where the sign-in check shows its spinner, so it does not jump between the two. */}
          <Suspense
            fallback={
              <div className="pointer-events-none fixed inset-0 grid place-items-center">
                <Spinner />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>
      <BottomNav links={adminLinks} />
      <AdminSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <AdminAccountPanel open={accountOpen} onOpenChange={setAccountOpen} onSignOut={() => setSignOutOpen(true)} />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={signOut} />
    </div>
  )
}
