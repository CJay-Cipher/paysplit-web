import { ArrowLeftRight, LayoutDashboard, Percent, Wallet, type LucideIcon } from 'lucide-react'

export interface NavLinkItem {
  to: string
  label: string
  icon: LucideIcon
}

export const navLinks: NavLinkItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/destinations', label: 'Destinations', icon: Wallet },
  { to: '/split-rules', label: 'Split Rules', icon: Percent },
]
