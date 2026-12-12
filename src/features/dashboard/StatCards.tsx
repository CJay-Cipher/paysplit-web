import type { UseQueryResult } from '@tanstack/react-query'
import { CalendarClock, PieChart, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Feedback'
import { StatCard } from '@/components/ui/StatCard'
import { formatDate, lagosToday, toApiDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { fundStatusLabel } from './errors'
import type { DashboardSummary } from './types'

export function StatCards({ query }: { query: UseQueryResult<DashboardSummary> }) {
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className={`h-[104px] rounded-[1.25rem] ${i === 2 ? 'col-span-2 sm:col-span-1' : ''}`} />
        ))}
      </div>
    )
  }
  // The balance card has its own error state; here we just show dashes so the page keeps its shape.
  const s = query.data
  const fund = fundStatusLabel(s?.fundStatus ?? 'unavailable')
  // The date is the person's own estimate. If it has come and nothing is there to split, say salary is still awaited.
  const awaited = Boolean(s?.nextSplitDate) && s?.fundStatus !== 'funded' && (s?.nextSplitDate ?? '').slice(0, 10) <= toApiDate(lagosToday())
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <StatCard
        label="Split Allocation"
        icon={PieChart}
        value={s ? formatKobo(s.allocation) : '-'}
        hint={s ? `${Math.round(s.allocationPercent)}% of salary · ${s.activeRules} active ${s.activeRules === 1 ? 'rule' : 'rules'}` : undefined}
      />
      <StatCard
        label="Total in Wallets"
        icon={Wallet}
        value={s ? formatKobo(s.walletsTotal) : '-'}
        hint={s ? `${s.walletsCount} ${s.walletsCount === 1 ? 'wallet' : 'wallets'}` : undefined}
      />
      <StatCard
        className="col-span-2 sm:col-span-1"
        label="Expected Next Split Run"
        icon={CalendarClock}
        value={awaited ? 'Awaiting salary' : s?.nextSplitDate ? formatDate(s.nextSplitDate) : 'Not scheduled'}
        hint={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            {awaited ? `Expected ${formatDate(s?.nextSplitDate)}, not received yet` : s?.nextSplitDate ? 'Expected date, not confirmed' : null}
            <span className="inline-flex items-center gap-2">
              Fund status <Badge tone={fund.tone}>{fund.label}</Badge>
            </span>
          </span>
        }
      />
    </div>
  )
}
