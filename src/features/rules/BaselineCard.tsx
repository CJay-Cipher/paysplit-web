import type { UseQueryResult } from '@tanstack/react-query'
import { AlertTriangle, Settings2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'
import { formatKobo } from '@/lib/money'
import { allocationSegments, type Segment } from './allocation'
import type { RuleSummary, SplitRule } from './types'

const COLOURS = ['#33a7f5', '#22d3ee', '#111827', '#0e4a73', '#1e3a8a', '#8b3df5', '#22a447', '#f5582a', '#f5b82a', '#ec4899']
const STRIPES = 'repeating-linear-gradient(135deg, transparent 0 5px, rgb(255 255 255 / 0.14) 5px 10px)'
const FRAME = 'rounded-[1.25rem] border border-primary-100/70 bg-gradient-to-b from-primary-50 to-surface p-4 sm:p-5'

/** One slice per active rule; until the rules arrive, the two totals the summary has. */
function slices(summary: RuleSummary, rules: SplitRule[] | undefined): Segment[] {
  if (rules) return allocationSegments(rules, summary.baselineSalary)
  return (
    [
      ['wallets', 'Wallets', summary.toWallets],
      ['beneficiaries', 'Beneficiaries', summary.toBeneficiaries],
    ] as const
  ).map(([id, label, amount]) => ({ id, label, amount, share: Math.min(100, (amount / summary.baselineSalary) * 100) }))
}

export function BaselineCard({ query, rules }: { query: UseQueryResult<RuleSummary>; rules?: SplitRule[] }) {
  if (query.isPending) {
    return (
      <div className={FRAME} role="status" aria-label="Loading salary baseline">
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:flex sm:justify-between">
          <Skeleton className="col-span-2 h-12 w-44" />
          <div className="col-span-2 flex gap-6">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-28" />
          </div>
        </div>
        <Skeleton className="mt-6 h-6 w-full rounded-lg" />
        <Skeleton className="mt-3 h-3 w-2/3" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <ErrorState error={query.error} title="We couldn't load your salary baseline" onRetry={() => void query.refetch()} />
      </div>
    )
  }
  const s = query.data

  if (s.baselineSalary <= 0) {
    return (
      <div className={cn(FRAME, 'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between')}>
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-action-ink">
            <Settings2 className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-semibold">Set your monthly salary first</h2>
            <p className="mt-0.5 max-w-[56ch] text-sm text-muted">Rules are checked against your monthly salary, so we can make sure you never allocate more than you earn.</p>
          </div>
        </div>
        <Link
          to="/settings#income"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-control border border-line bg-surface px-4 text-[13px] font-medium text-ink hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2"
        >
          Add salary details
        </Link>
      </div>
    )
  }

  const parts = slices(s, rules).filter((p) => p.share > 0)
  const free = formatKobo(Math.max(0, s.remainder))
  const percent = Math.round(s.allocatedPercent)
  const spoken = `${percent}% of your salary is allocated. ${parts.map((p) => `${p.label} ${formatKobo(p.amount)}`).join(', ')}${parts.length ? ', ' : ''}${free} unallocated.`

  return (
    <div className={FRAME}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <Figure label="Monthly Salary Baseline" value={formatKobo(s.baselineSalary)} large />
        <div className="grid grid-cols-2 gap-3 sm:flex sm:gap-8">
          <Figure label="Total Allocated" value={formatKobo(s.totalAllocated)} />
          <Figure label="Spend Account Remainder" value={free} tone={s.overAllocated ? 'text-danger-ink' : 'text-success-ink'} />
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-ink-soft">
          <p>
            Allocation progress: <span className="font-semibold text-ink">{percent}% of salary</span>
          </p>
          <p>{free} unallocated</p>
        </div>
        <div role="img" aria-label={spoken} className="flex h-6 overflow-hidden rounded-lg bg-ink/[0.06]">
          {parts.map((p, i) => (
            <div key={p.id} title={`${p.label}: ${formatKobo(p.amount)}`} className="h-full border-r border-white/70 transition-[width] duration-400 ease-out" style={{ width: `${p.share}%`, backgroundColor: COLOURS[i % COLOURS.length], backgroundImage: STRIPES }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-soft">
          {parts.map((p, i) => (
            <Legend key={p.id} colour={COLOURS[i % COLOURS.length]} label={p.label} />
          ))}
          <Legend colour="#d1d5db" label="Spend balance" />
        </ul>
      </div>

      {s.overAllocated && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-control bg-danger-tint px-3.5 py-3 text-sm text-danger-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your active rules add up to more than your monthly salary. Pause or reduce a rule so every split can run.
        </p>
      )}
    </div>
  )
}

function Figure({ label, value, tone, large }: { label: string; value: string; tone?: string; large?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cn('mt-1 font-display font-bold tracking-tight [overflow-wrap:anywhere]', large ? 'text-2xl sm:text-[28px]' : 'text-base sm:text-lg', tone ?? 'text-ink')}>{value}</p>
    </div>
  )
}

function Legend({ colour, label }: { colour: string; label: string }) {
  return (
    <li className="flex min-w-0 items-center gap-1.5">
      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} />
      <span className="truncate">{label}</span>
    </li>
  )
}
