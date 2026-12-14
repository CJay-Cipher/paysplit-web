import { lazy, Suspense, useEffect, useState } from 'react'
import { Bell, ChevronDown, Search } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/features/auth/auth-context'
import { AccountPanel } from './AccountPanel'
import { useUnreadCount } from './useUnreadCount'
import { BottomNav } from './BottomNav'
import { MobileNav } from './MobileNav'
import { headerLinkClass, navLinks } from './nav-links'
import { SignOutDialog } from './SignOutDialog'

// Loaded when first wanted: most visits never open it.
const loadSearch = () => import('@/features/search/GlobalSearch')
const GlobalSearch = lazy(loadSearch)

export function AppShell() {
  const { user, signOut } = useAuth()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const unread = useUnreadCount().data ?? 0
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchUsed, setSearchUsed] = useState(false)

  const openSearch = () => {
    setSearchUsed(true)
    setSearchOpen(true)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Not on top of another dialog.
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k' || document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      setSearchUsed(true)
      setSearchOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    // A full-width band is a scrollbar wider than the page: clip it (not hidden, so the header stays sticky).
    <div className="min-h-dvh bg-page has-[[data-bleed]]:overflow-x-clip">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 shadow-[0_8px_24px_-18px_rgb(16_40_80/0.35)] backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-[1440px] items-center justify-between gap-4 px-3 sm:px-5 md:grid md:h-14 md:grid-cols-[1fr_auto_1fr] lg:px-6">
          <div className="justify-self-start">
            <MobileNav unread={unread} onSignOut={() => setSignOutOpen(true)} />
            <Link to="/dashboard" aria-label="Paysplit dashboard" className="hidden md:block">
              <Logo />
            </Link>
          </div>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className={headerLinkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2 md:justify-self-end">
            <button
              type="button"
              onClick={openSearch}
              onPointerEnter={() => void loadSearch()}
              onFocus={() => void loadSearch()}
              aria-label="Search"
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K"
              title="Search (Ctrl K)"
              className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50"
            >
              <Search className="size-5" aria-hidden />
            </button>
            <Link
              to="/notifications"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50"
            >
              <Bell className="size-5" aria-hidden />
              {unread > 0 && <span aria-hidden className="absolute right-2 top-2 size-2.5 rounded-full border-2 border-surface bg-danger-ink" />}
            </Link>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-haspopup="dialog"
              className="grid size-10 place-items-center rounded-full hover:bg-gray-50 lg:flex lg:w-auto lg:gap-2 lg:border lg:border-line lg:bg-surface lg:pl-1 lg:pr-2.5"
            >
              <Avatar src={user?.profileImageUrl} firstName={user?.firstName} lastName={user?.lastName} className="size-8 text-xs" />
              <span aria-hidden className="hidden max-w-[10ch] truncate text-sm font-medium lg:block">
                {user?.firstName}
              </span>
              <ChevronDown className="hidden size-4 text-muted lg:block" aria-hidden />
              <span className="sr-only">{user ? `${user.firstName}, your account` : 'Your account'}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1440px] px-3 pb-28 pt-4 sm:px-5 sm:pt-6 md:pb-16 lg:px-6">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <BottomNav />
      <AccountPanel open={accountOpen} onOpenChange={setAccountOpen} onSignOut={() => setSignOutOpen(true)} />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={signOut} />
      {searchUsed && (
        <Suspense fallback={null}>
          <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}
    </div>
  )
}
