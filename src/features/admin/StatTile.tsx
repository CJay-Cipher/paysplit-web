import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

/** Words that would wrap on a narrow phone have a shorter form there. `early` switches for longer words. */
export function Fit({ full, short, early }: { full: string; short?: string; early?: boolean }) {
  if (!short) return full
  return (
    <>
      <span className={early ? 'max-[419px]:hidden' : 'max-[359px]:hidden'}>{full}</span>
      <span className={early ? 'min-[420px]:hidden' : 'min-[360px]:hidden'}>{short}</span>
    </>
  )
}

interface StatTileProps {
  /** Where the tile leads; without it the tile is only a figure */
  to?: string
  onClick?: () => void
  label: string
  shortLabel?: string
  /** The long label needs the short one on ordinary phones too */
  longLabel?: boolean
  value: ReactNode
  hint: ReactNode
  aside?: string
  /** Money is long: it shrinks with a narrow phone so it stays on one line */
  money?: boolean
  className?: string
}

const SHELL = 'group flex min-w-0 flex-col gap-2 rounded-[1.25rem] border border-primary-100 bg-gradient-to-b from-primary-50/80 to-primary-50/30 p-3 text-left sm:gap-4 sm:p-4'
const LIFT = 'transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-card'

/** A headline figure on the admin pages, opening what is behind it. */
export function StatTile({ to, onClick, label, shortLabel, longLabel, value, hint, aside, money, className }: StatTileProps) {
  const opens = Boolean(to || onClick)
  const inside = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs font-medium text-ink-soft sm:text-[13px]">
        <Fit full={label} short={shortLabel} early={longLabel} />
        {opens && <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />}
      </span>
      <span className={cn('font-display font-bold tracking-tight text-ink [overflow-wrap:anywhere]', money ? 'text-[clamp(0.95rem,4.6vw,1.5rem)] leading-8' : 'text-xl leading-8 sm:text-2xl')}>{value}</span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted sm:text-[13px]">
        <span>{hint}</span>
        {aside && <span className="font-medium text-action-ink underline-offset-2 group-hover:underline">{aside}</span>}
      </span>
    </>
  )
  if (to) {
    return (
      <Link to={to} className={cn(SHELL, LIFT, className)}>
        {inside}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(SHELL, LIFT, 'focus-visible:outline-2 focus-visible:outline-solid', className)}>
        {inside}
      </button>
    )
  }
  return <div className={cn(SHELL, className)}>{inside}</div>
}
