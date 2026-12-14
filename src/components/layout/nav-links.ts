import { ArrowLeftRight, LayoutDashboard, Split, Wallet, type LucideIcon } from 'lucide-react'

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
