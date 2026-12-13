import { AlertTriangle, Settings2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'
import { formatKobo } from '@/lib/money'
import type { UseQueryResult } from '@tanstack/react-query'
import type { RuleSummary } from './types'

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, (part / whole) * 100) : 0)

export function BaselineCard({ query }: { query: UseQueryResult<RuleSummary> }) {
  if (query.isPending) {
    return (
      <Card className="p-3.5 sm:p-6" role="status" aria-label="Loading salary baseline">
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-6">
          <Skeleton className="col-span-2 h-12 w-44 sm:col-span-1" />
          <Skeleton className="h-12 w-32" />
          <Skeleton className="h-12 w-32" />
        </div>
        <Skeleton className="mt-5 h-3.5 w-full rounded-full" />
      </Card>
    )
  }
  if (query.isError) {
    return (
      <Card>
        <ErrorState error={query.error} title="We couldn't load your salary baseline" onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  const s = query.data

  if (s.baselineSalary <= 0) {
    return (
      <Card className="p-3.5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-50 text-action-ink">
              <Settings2 className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-semibold">Set your monthly salary first</h2>
              <p className="mt-0.5 max-w-[56ch] text-sm text-muted">Rules are checked against your monthly salary, so we can make sure you never allocate more than you earn.</p>
            </div>
          </div>
          <Link to="/settings#income">
            <Button variant="outline" className="w-full sm:w-auto">
              Add salary details
            </Button>
          </Link>
        </div>
      </Card>
    )
  }

  const walletsPct = pct(s.toWallets, s.baselineSalary)
  const beneficiariesPct = pct(s.toBeneficiaries, s.baselineSalary)
  const freePct = Math.max(0, 100 - walletsPct - beneficiariesPct)
  const summary = `${Math.round(s.allocatedPercent)}% of your salary is allocated: ${formatKobo(s.toWallets)} to wallets, ${formatKobo(s.toBeneficiaries)} to beneficiaries, ${formatKobo(Math.max(0, s.remainder))} unallocated.`

  return (
    <Card className="p-3.5 sm:p-6">
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-6">
        <Figure className="col-span-2 sm:col-span-1" label="Monthly Salary Baseline" value={formatKobo(s.baselineSalary)} />
        <Figure label="Total Allocated" value={formatKobo(s.totalAllocated)} hint={`${Math.round(s.allocatedPercent)}% of Salary`} />
        <Figure
          label="Spend Account Remainder"
          value={formatKobo(Math.max(0, s.remainder))}
          hint={s.overAllocated ? undefined : `${Math.round(s.remainderPercent)}% unallocated`}
          danger={s.overAllocated}
        />
      </div>

      <div className="mt-5">
        <div role="img" aria-label={summary} className="flex h-3.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full bg-gradient-to-r from-primary-400 to-primary-500 transition-[width] duration-400 ease-out" style={{ width: `${walletsPct}%` }} />
          <div className="h-full bg-[#8B3DF5]" style={{ width: `${beneficiariesPct}%` }} />
          <div className="h-full" style={{ width: `${freePct}%` }} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft">
          <Legend color="bg-primary-500" label={`Wallets ${formatKobo(s.toWallets)}`} />
          <Legend color="bg-[#8B3DF5]" label={`Beneficiaries ${formatKobo(s.toBeneficiaries)}`} />
          <Legend color="bg-gray-200" label={`Unallocated ${formatKobo(Math.max(0, s.remainder))}`} />
        </ul>
      </div>

      {s.overAllocated && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-control bg-danger-tint px-3.5 py-3 text-sm text-danger-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your active rules add up to more than your monthly salary. Pause or reduce a rule so every split can run.
        </p>
      )}
    </Card>
  )
}

function Figure({ label, value, hint, danger, className }: { label: string; value: string; hint?: string; danger?: boolean; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cn('mt-1 text-xl font-semibold tracking-tight sm:text-[28px]', danger && 'text-danger-ink')}>{value}</p>
      {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={cn('size-2.5 rounded-full', color)} />
      {label}
    </li>
  )
}
