import type { UseQueryResult } from '@tanstack/react-query'
import { PieChart as PieIcon } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'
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
      <h2 className="text-base font-semibold text-ink">Salary Partition</h2>
      <p className="mt-0.5 text-[13px] text-muted">How each salary is shared out</p>
      <div className="mt-4 flex flex-1 flex-col justify-center">
        {query.isPending ? (
          <div role="status" aria-label="Loading salary partition" className="mx-auto">
            <Skeleton className="size-[200px] rounded-full" />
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

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center lg:flex-col xl:flex-row">
      <div role="img" aria-label={summaryText} className="relative size-[200px] shrink-0">
        <PieChart width={200} height={200} accessibilityLayer={false}>
          <Pie data={data} dataKey="value" innerRadius={72} outerRadius={96} paddingAngle={data.filter((d) => d.value > 0).length > 1 ? 2 : 0} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
        <div aria-hidden className="absolute inset-0 grid place-items-center">
          <div className="max-w-[120px] text-center">
            <p className="text-xs text-muted">Salary Remaining</p>
            <p className="mt-0.5 text-lg font-semibold leading-tight tracking-tight text-ink">{formatKobo(remaining)}</p>
            <p className="text-xs font-medium text-ink-soft">{leftPercent}% left</p>
          </div>
        </div>
      </div>
      <ul className="w-full max-w-[260px] space-y-3 text-sm">
        {data.map((d) => (
          <li key={d.name} className="flex items-start gap-2.5">
            <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: d.color }} />
            <span className="min-w-0 flex-1">
              <span className="block text-ink-soft">{d.name}</span>
              <span className="font-semibold tabular-nums text-ink">{formatKobo(d.value)}</span>
              <span className="ml-1.5 text-[13px] text-muted">{pct(d.value, p.baselineSalary)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
