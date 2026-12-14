import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { navLinks, type NavLinkItem } from './nav-links'

/** The phone layout's tab bar, floating within reach of a thumb. Settings and log out stay under the avatar. */
export function BottomNav({ links = navLinks }: { links?: NavLinkItem[] }) {
  return (
    // the strip around the bar lets taps through to the page behind it
    <nav aria-label="Main" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <ul
        className="pointer-events-auto mx-auto grid max-w-[480px] rounded-full border border-line bg-surface/95 p-1 shadow-[0_14px_32px_-14px_rgb(16_40_80/0.4),0_2px_8px_-4px_rgb(16_40_80/0.18)] backdrop-blur-md"
        style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}
      >
        {links.map(({ to, short, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) => cn('flex min-h-12 flex-col items-center justify-center rounded-full text-[11px] font-medium leading-4 focus-visible:-outline-offset-2', isActive ? 'text-action-ink' : 'text-muted')}
            >
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-6 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-primary-100')}>
                    <Icon className="size-[18px]" aria-hidden />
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
