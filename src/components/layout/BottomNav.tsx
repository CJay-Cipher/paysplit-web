import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { navLinks, type NavLinkItem } from './nav-links'

/** The phone layout's tab bar, within reach of a thumb. Settings and log out stay under the avatar. */
export function BottomNav({ links = navLinks }: { links?: NavLinkItem[] }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-18px_rgb(16_40_80/0.35)] backdrop-blur-md md:hidden">
      <ul className="mx-auto grid max-w-[520px]" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>
        {links.map(({ to, short, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) => cn('flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium focus-visible:-outline-offset-4', isActive ? 'text-action-ink' : 'text-muted')}
            >
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-7 w-14 place-items-center rounded-full transition-colors', isActive && 'bg-primary-100')}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {short}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
