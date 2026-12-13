import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Feedback'
import { useWallets } from '@/features/destinations/api'
import { cn } from '@/lib/cn'
import { formatDate, lagosToday, toApiDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { fundStatusLabel } from './errors'
import type { DashboardSummary } from './types'

interface TileProps {
  to: string
  label: string
  value: ReactNode
  left?: ReactNode
  right?: ReactNode
  className?: string
}

/** A tinted summary card that opens the page behind the number. */
function Tile({ to, label, value, left, right, className }: TileProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex min-w-0 flex-col gap-1.5 rounded-[1.25rem] border border-primary-100 bg-gradient-to-b from-primary-50/80 to-primary-50/30 p-3 transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-card sm:gap-2.5 sm:p-4',
        className,
      )}
    >
      <span className="flex items-center justify-between gap-2 text-xs text-ink-soft sm:text-[13px]">
        {label}
        <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-ink sm:text-2xl">{value}</span>
      <span className="mt-auto flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted">
        <span>{left}</span>
        {right}
      </span>
    </Link>
  )
}

export function StatCards({ query }: { query: UseQueryResult<DashboardSummary> }) {
  const wallets = useWallets()
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className={cn('h-[104px] rounded-[1.25rem] sm:h-[120px]', i === 2 && 'col-span-2 sm:col-span-1')} />
        ))}
      </div>
    )
  }
  // The balance has its own error state; here we just show dashes so the page keeps its shape.
  const s = query.data
  const fund = fundStatusLabel(s?.fundStatus ?? 'unavailable')
  // The date is the person's own estimate. If it has come and nothing is there to split, say salary is still awaited.
  const awaited = Boolean(s?.nextSplitDate) && s?.fundStatus !== 'funded' && (s?.nextSplitDate ?? '').slice(0, 10) <= toApiDate(lagosToday())
  const targeted = wallets.data?.filter((w) => w.progress !== null).length ?? 0
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
      <Tile
        to="/split-rules"
        label="Split Allocation"
        value={s ? formatKobo(s.allocation) : '-'}
        left={s && `${s.activeRules} active ${s.activeRules === 1 ? 'rule' : 'rules'}`}
        right={s && <span className="font-medium text-success-ink">{Math.round(s.allocationPercent)}% of salary</span>}
      />
      <Tile
        to="/destinations"
        label="Total in Wallets"
        value={s ? formatKobo(s.walletsTotal) : '-'}
        left={s && `${s.walletsCount} ${s.walletsCount === 1 ? 'wallet' : 'wallets'}`}
        right={targeted > 0 && <span>{targeted} with targets</span>}
      />
      <Tile
        to="/settings"
        className="col-span-2 sm:col-span-1"
        label="Expected Next Split Run"
        value={awaited ? 'Awaiting salary' : s?.nextSplitDate ? formatDate(s.nextSplitDate) : 'Not scheduled'}
        left={awaited ? `Expected ${formatDate(s?.nextSplitDate)}, not received` : s?.nextSplitDate ? 'Estimate, not confirmed' : null}
        right={
          <span className="inline-flex items-center gap-1.5">
            Fund status <Badge tone={fund.tone}>{fund.label}</Badge>
          </span>
        }
      />
    </div>
  )
}
