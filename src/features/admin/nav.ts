import { LayoutDashboard, Settings, Users } from 'lucide-react'
import type { NavLinkItem } from '@/components/layout/nav-links'

export const adminLinks: NavLinkItem[] = [
  { to: '/admin/overview', label: 'Overview', short: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Manage Users', short: 'Users', icon: Users },
  { to: '/admin/settings', label: 'Settings', short: 'Settings', icon: Settings },
]
