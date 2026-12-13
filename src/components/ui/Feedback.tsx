import { AlertTriangle, Inbox, Loader2, RefreshCw, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { ApiError } from '@/lib/api'
import { Button } from './Button'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

/**
 * Content that stays on screen while fresh data loads (a new filter, search or page): it dims, with a spinner over it.
 * The spinner waits a moment, so a quick reply does not flash it.
 */
export function Refreshing({ busy, className, children }: { busy: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative', className)} aria-busy={busy}>
      <div className={cn('transition-opacity', busy && 'opacity-50')}>{children}</div>
      {busy && (
        <span className="pointer-events-none absolute inset-x-0 top-10 z-10 flex animate-[fade_150ms_ease-out_200ms_backwards] justify-center">
          <span className="grid size-10 place-items-center rounded-full border border-line bg-surface shadow-card">
            <Spinner label="Updating" />
          </span>
        </span>
      )}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  // `cn` does not merge classes, so the default corner would beat a caller's `rounded-full`: leave it off then.
  const shaped = /(^|\s)rounded-/.test(className ?? '')
  return <div aria-hidden className={cn('relative overflow-hidden bg-gray-100 before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_ease-in-out_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent', !shaped && 'rounded-lg', className)} />
}

/** Loading state for a list: rows shaped like the ones that replace them. */
export function ListSkeleton({ rows = 5, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col divide-y divide-line/70">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-1 py-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-16 shrink-0" />
        </div>
      ))}
    </div>
  )
}

interface EmptyProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }: EmptyProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="grid size-12 place-items-center rounded-full bg-primary-50 text-action-ink">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description && <p className="max-w-[42ch] text-sm text-muted">{description}</p>}
      {action}
    </div>
  )
}

interface ErrorProps {
  error?: unknown
  title?: string
  onRetry?: () => void
  className?: string
}

/** Error state with a retry button. Distinguishes "you're offline" from "server problem". */
export function ErrorState({ error, title, onRetry, className }: ErrorProps) {
  const offline = error instanceof ApiError && error.isNetwork
  const message = error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="grid size-12 place-items-center rounded-full bg-danger-tint text-danger-ink">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h2 className="text-base font-semibold text-ink">{title ?? (offline ? "You're offline" : "We couldn't load this")}</h2>
      <p className="max-w-[42ch] text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden /> Try again
        </Button>
      )}
    </div>
  )
}

/** Inline form-level error banner */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-3.5 py-3 text-sm text-danger-ink">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}
