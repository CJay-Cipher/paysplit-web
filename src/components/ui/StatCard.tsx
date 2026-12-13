import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface StatCardProps {
  label: string
  value?: ReactNode
  hint?: ReactNode
  /** In place of the value and hint, for a tile that shows something else */
  children?: ReactNode
  className?: string
}

/** A figure on the design's pale blue tile. */
export function StatCard({ label, value, hint, children, className }: StatCardProps) {
  return (
    <div className={cn('flex min-w-0 flex-col rounded-[1.25rem] border border-primary-100/70 bg-gradient-to-b from-primary-50 to-surface p-3 sm:p-4', className)}>
      <p className="text-[13px] font-medium text-ink-soft">{label}</p>
      {children ? (
        <div className="mt-auto pt-3">{children}</div>
      ) : (
        <>
          <p className="mt-2 font-display text-lg font-bold tracking-tight text-ink [overflow-wrap:anywhere] sm:mt-4 sm:text-2xl">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted sm:text-[13px]">{hint}</p>}
        </>
      )}
    </div>
  )
}
