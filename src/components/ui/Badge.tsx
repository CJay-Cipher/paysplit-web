import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'

const tones: Record<Tone, string> = {
  success: 'bg-success-tint text-success-ink',
  danger: 'bg-danger-tint text-danger-ink',
  warning: 'bg-warning-tint text-warning-ink',
  neutral: 'bg-gray-50 text-ink-soft',
  info: 'bg-primary-50 text-primary-800',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium leading-none sm:h-6 sm:px-2.5 sm:text-xs', tones[tone], className)}>
      {children}
    </span>
  )
}

/** Maps API transaction / rule statuses to a pill. Never colour alone: the text always says the status. */
export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase()
  const tone: Tone =
    key === 'success' || key === 'active' || key === 'approved' || key === 'completed'
      ? 'success'
      : key === 'failed' || key === 'rejected' || key === 'reversed'
        ? 'danger'
        : key === 'pending' || key === 'processing' || key === 'paused' || key === 'in_review'
          ? 'warning'
          : 'neutral'
  const label = key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
  return <Badge tone={tone}>{label}</Badge>
}
