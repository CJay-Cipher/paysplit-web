import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: LucideIcon
  className?: string
}

export function StatCard({ label, value, hint, icon: Icon, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-[1.25rem] border border-line bg-gradient-to-b from-surface to-panel p-3 shadow-card transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-lift sm:p-5',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-xs text-muted sm:text-[13px]">{label}</p>
        <p className="mt-1 font-display text-lg font-bold sm:mt-1.5 tracking-tight text-ink sm:text-2xl">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted sm:text-[13px]">{hint}</p>}
      </div>
      {Icon && (
        <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-action-ink ring-1 ring-inset ring-primary-100 sm:grid">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
    </div>
  )
}
