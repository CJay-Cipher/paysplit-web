import { ArrowLeftRight, LayoutDashboard, Split, Wallet, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface NavLinkItem {
  to: string
  label: string
  /** A shorter name for the phone tab bar, where room is tight. */
  short: string
  icon: LucideIcon
}

export const navLinks: NavLinkItem[] = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', short: 'History', icon: ArrowLeftRight },
  { to: '/destinations', label: 'Destinations', short: 'Wallets', icon: Wallet },
  { to: '/split-rules', label: 'Split Rules', short: 'Rules', icon: Split },
]

/** A page link in the header, on tablet and desktop. */
export const headerLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative flex h-10 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors lg:px-4',
    isActive
      ? 'text-ink after:absolute after:inset-x-3 after:-bottom-1.5 after:h-[3px] after:rounded-full after:bg-action lg:after:inset-x-4'
      : 'text-muted hover:bg-gray-50 hover:text-ink',
  )

/** A row in the phone menu. */
export const drawerLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium transition-colors',
    isActive ? 'bg-primary-50 text-action-ink' : 'text-ink-soft hover:bg-gray-50 hover:text-ink',
  )
