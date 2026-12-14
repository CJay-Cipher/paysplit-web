import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

const tones = {
  warning: 'bg-warning-tint text-warning-ink',
  success: 'bg-success-tint text-success-ink',
}

interface Props {
  icon: LucideIcon
  tone: keyof typeof tones
  title?: string
  role?: 'status' | 'alert'
  children?: ReactNode
}

/** A short message with its icon, for the notices inside a verification step. */
export function Callout({ icon: Icon, tone, title, role, children }: Props) {
  return (
    <div role={role} className={cn('flex w-full items-center gap-3 rounded-2xl p-3.5 text-left', tones[tone])}>
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface">
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0 text-[13px] leading-5 text-pretty">
        {title && <p className="text-sm font-semibold">{title}</p>}
        {children && <p>{children}</p>}
      </div>
    </div>
  )
}
