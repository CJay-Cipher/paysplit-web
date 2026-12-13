import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronRight, PieChart as PieIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { formatKobo } from '@/lib/money'
import { BENEFICIARY_COLOR, REMAINING_COLOR, WALLET_COLOR } from './chart-colors'
import type { DashboardSummary } from './types'

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

export function PartitionCard({ query, onAddSalary }: { query: UseQueryResult<DashboardSummary>; onAddSalary: () => void }) {
  return (
    <Card className="flex flex-col p-3.5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink sm:text-base">Salary Partition</h2>
        <Link to="/split-rules" className="inline-flex items-center gap-1 text-sm font-medium text-action-ink hover:underline">
          See rules <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-center">
        {query.isPending ? (
          <div role="status" aria-label="Loading salary partition" className="flex flex-col items-center gap-4 sm:gap-5">
            <div className="relative size-[180px] sm:size-[220px]">
              <Skeleton className="size-full rounded-full" />
              <span className="absolute inset-[9%] rounded-full bg-surface" />
            </div>
            <div className="grid w-full grid-cols-2 gap-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} title="We couldn't load your partition" onRetry={() => void query.refetch()} className="py-8" />
        ) : query.data.partition.baselineSalary <= 0 ? (
          <EmptyState
            icon={PieIcon}
            title="Add your salary first"
            description="Tell us what you earn and we will show how much of it is allocated."
            className="py-8"
            action={
              <Button variant="outline" size="sm" onClick={onAddSalary}>
                Add salary details
              </Button>
            }
          />
        ) : (
          <Donut summary={query.data} />
        )}
      </div>
    </Card>
  )
}

function Donut({ summary }: { summary: DashboardSummary }) {
  const p = summary.partition
  const remaining = Math.max(0, p.remaining)
  const data = [
    { name: 'Wallets', value: p.toWallets, color: WALLET_COLOR },
    { name: 'Beneficiaries', value: p.toBeneficiaries, color: BENEFICIARY_COLOR },
    { name: 'Salary remaining', value: remaining, color: REMAINING_COLOR },
  ]
  const leftPercent = Math.max(0, Math.round(p.remainingPercent))
  const summaryText = `${formatKobo(remaining)} of your ${formatKobo(p.baselineSalary)} salary is unallocated (${leftPercent}%). ${formatKobo(p.toWallets)} goes to wallets and ${formatKobo(p.toBeneficiaries)} to beneficiaries.`

  const shares = [
    { name: 'Wallets', value: p.toWallets, color: WALLET_COLOR, to: '/destinations' },
    { name: 'Beneficiaries', value: p.toBeneficiaries, color: BENEFICIARY_COLOR, to: '/destinations?tab=beneficiaries' },
  ]

  return (
    <div className="flex flex-col items-center gap-4 sm:gap-5">
      <div role="img" aria-label={summaryText} className="relative size-[180px] shrink-0 sm:size-[220px]">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 220, height: 220 }}>
          <PieChart accessibilityLayer={false}>
            <Pie data={data} dataKey="value" innerRadius="82%" outerRadius="95%" paddingAngle={data.filter((d) => d.value > 0).length > 1 ? 2 : 0} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div aria-hidden className="absolute inset-[13.5%] grid place-items-center rounded-full border border-dashed border-gray-200">
          <div className="max-w-[88%] text-center">
            <p className="text-[11px] text-muted sm:text-xs">Salary Remaining</p>
            <p className="mt-0.5 text-[17px] font-semibold leading-tight tracking-tight text-ink sm:text-xl">{formatKobo(remaining)}</p>
            <p className="mt-0.5 text-xs font-medium text-success-ink">{leftPercent}% left</p>
          </div>
        </div>
      </div>
      <ul className="grid w-full gap-1 min-[360px]:grid-cols-2 sm:gap-2 lg:grid-cols-1 xl:grid-cols-2">
        {shares.map((d) => (
          <li key={d.name}>
            <Link to={d.to} className="flex items-center gap-2 rounded-xl py-1.5 pl-1 pr-1 hover:bg-gray-50 sm:gap-2.5 sm:pl-2">
              <span aria-hidden className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold tabular-nums text-ink sm:text-base">{formatKobo(d.value)}</span>
                <span className="block text-xs text-muted">
                  {d.name} · {pct(d.value, p.baselineSalary)}%
                </span>
              </span>
              <ChevronRight className="hidden size-4 shrink-0 text-muted sm:block" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
