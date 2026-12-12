import { useEffect, useState } from 'react'
import { Bell, LogOut, Menu, Settings, User, X } from 'lucide-react'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import { useAuth } from '@/features/auth/auth-context'
import { useUnreadCount } from './useUnreadCount'
import { SignOutDialog } from './SignOutDialog'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/split-rules', label: 'Split Rules' },
]

export function AppShell() {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const unread = useUnreadCount().data ?? 0
  const { pathname } = useLocation()

  // Escape closes the mobile menu
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex h-10 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors lg:px-4',
      isActive
        ? 'text-ink after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-action lg:after:inset-x-4'
        : 'text-muted hover:bg-gray-50 hover:text-ink',
    )

  return (
    <div className="min-h-dvh bg-page">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 shadow-[0_8px_24px_-18px_rgb(16_40_80/0.35)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-3 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-10">
          <Link to="/dashboard" aria-label="Paysplit dashboard" className="justify-self-start">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2 md:justify-self-end">
            <Link
              to="/notifications"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative grid size-10 place-items-center rounded-full text-ink-soft hover:bg-gray-50"
            >
              <Bell className="size-5" aria-hidden />
              {unread > 0 && <span aria-hidden className="absolute right-2 top-2 size-2.5 rounded-full border-2 border-surface bg-danger-ink" />}
            </Link>
            <Dropdown.Root>
              <Dropdown.Trigger
                className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-1 hover:bg-gray-50 lg:pr-3"
              >
                <Avatar src={user?.profileImageUrl} firstName={user?.firstName} lastName={user?.lastName} className="size-8 text-xs" />
                <span aria-hidden className="hidden max-w-[10ch] truncate text-sm font-medium lg:block">
                  {user?.firstName}
                </span>
                <span className="sr-only">{user ? `${user.firstName}, account menu` : 'Account menu'}</span>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-48 rounded-control border border-line bg-surface p-1.5 shadow-modal"
                >
                  <Dropdown.Item asChild>
                    <Link to="/settings" className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm outline-none data-[highlighted]:bg-primary-50">
                      <User className="size-4" aria-hidden /> Profile &amp; settings
                    </Link>
                  </Dropdown.Item>
                  <Dropdown.Item asChild>
                    <Link to="/settings#notifications" className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm outline-none data-[highlighted]:bg-primary-50">
                      <Settings className="size-4" aria-hidden /> Notification settings
                    </Link>
                  </Dropdown.Item>
                  <Dropdown.Item
                    onSelect={() => setSignOutOpen(true)}
                    className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm text-danger-ink outline-none data-[highlighted]:bg-danger-tint"
                  >
                    <LogOut className="size-4" aria-hidden /> Sign out
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full hover:bg-gray-50 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>
        {/* Mobile menu: floats over the page (does not push it down) and fades and slides in and out. */}
        <div
          aria-hidden
          onClick={() => setMenuOpen(false)}
          className={cn(
            'absolute inset-x-0 top-full h-dvh touch-none bg-primary-850/40 transition-opacity duration-200 md:hidden',
            menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />
        <nav
          id="mobile-nav"
          aria-label="Main"
          className={cn(
            'absolute inset-x-0 top-full border-b border-line bg-surface px-3 pb-3 pt-2 shadow-modal transition-[opacity,transform,visibility] duration-200 ease-out md:hidden',
            menuOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0',
          )}
        >
          <ul className="flex flex-col gap-0.5">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex h-12 items-center rounded-control px-3 text-[15px] font-medium transition-colors',
                      isActive ? 'bg-primary-50 text-ink shadow-[inset_3px_0_0_var(--color-action)]' : 'text-ink-soft active:bg-gray-50',
                    )
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1400px] px-3 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-10">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </div>
  )
}
