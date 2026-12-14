import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'

export function AdminBadge({ className }: { className?: string }) {
  return <span className={cn('rounded-full bg-primary-850 px-2 py-0.5 text-[11px] font-semibold leading-4 text-white', className)}>Admin</span>
}

export function AdminLogo() {
  return (
    <span className="flex items-center gap-2">
      <Logo />
      <AdminBadge />
    </span>
  )
}
