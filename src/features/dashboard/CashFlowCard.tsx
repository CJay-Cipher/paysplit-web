import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type TooltipContentProps } from 'recharts'
import { addDays, addMonths, format, parse, startOfMonth } from 'date-fns'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton, Refreshing } from '@/components/ui/Feedback'
import { Segmented } from '@/components/ui/Tabs'
import { Select } from '@/components/ui/Select'
import { cn } from '@/lib/cn'
import { lagosToday, toApiDate } from '@/lib/format'
import { formatCompactKobo, formatKobo } from '@/lib/money'
import { useCashFlow } from './api'
import { niceTicks } from './chart-scale'
import { BENEFICIARY_COLOR, WALLET_COLOR } from './chart-colors'
import type { CashFlow } from './types'

type Range = '6m' | '3m' | '30d'
const RANGES: { value: Range; label: string }[] = [
  { value: '6m', label: 'Last 6 months' },
  { value: '3m', label: 'Last 3 months' },
  { value: '30d', label: 'Last 30 days' },
]

function rangeDates(range: Range): { from: string; to: string } {
  const today = lagosToday()
  const from = range === '30d' ? addDays(today, -29) : startOfMonth(addMonths(today, range === '6m' ? -5 : -2))
  return { from: toApiDate(from), to: toApiDate(today) }
}

interface Point {
  key: string
  axis: string
  full: string
  wallets: number
  beneficiaries: number
  /** Beneficiaries drawn downwards. */
  out: number
}

function toPoints(data: CashFlow): Point[] {
  return data.buckets.map((b) => {
    const monthly = data.granularity === 'month'
    const date = parse(monthly ? `${b.period}-01` : b.period, 'yyyy-MM-dd', new Date())
    return {
      key: b.period,
      axis: monthly ? format(date, 'MMM') : format(date, 'd MMM'),
      full: monthly ? format(date, 'MMMM yyyy') : format(date, 'EEEE, d MMMM yyyy'),
      wallets: b.toWallets,
      beneficiaries: b.toBeneficiaries,
      out: -b.toBeneficiaries,
    }
  })
}

function CashTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as Point | undefined
  if (!active || !point) return null
  const rows = [
    { name: 'Wallets', value: point.wallets, color: WALLET_COLOR },
    { name: 'Beneficiaries', value: point.beneficiaries, color: BENEFICIARY_COLOR },
  ]
  return (
    <div className="rounded-control border border-line bg-surface px-3.5 py-3 shadow-modal">
      <p className="text-[13px] font-medium text-muted">{point.full}</p>
      <ul className="mt-2 space-y-1.5">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-2.5 text-sm">
            <span aria-hidden className="h-0.5 w-3.5 rounded-full" style={{ backgroundColor: r.color, height: 3 }} />
            <span className="font-semibold tabular-nums text-ink">{formatKobo(r.value)}</span>
            <span className="text-muted">{r.name}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** As in the design: a soft column with a solid cap at its value; the latest and hovered ones are filled in. */
function CapBar({ x, y, width, height, color, solid }: BarShapeProps & { color: string; solid: boolean }) {
  const down = height < 0
  const top = down ? y + height : y
  const size = Math.abs(height)
  if (size < 1 || width <= 0) return null
  return (
    <g>
      <rect x={x} y={top} width={width} height={size} rx={8} fill={color} opacity={solid ? 1 : 0.14} />
      {!solid && <rect x={x} y={down ? top + size - 3 : top} width={width} height={3} rx={1.5} fill={color} />}
    </g>
  )
}

export function CashFlowCard() {
  const [range, setRange] = useState<Range>('6m')
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const { from, to } = useMemo(() => rangeDates(range), [range])
  const query = useCashFlow(from, to)
  const data = query.data
  const points = useMemo(() => (data ? toPoints(data) : []), [data])
  // The same scale above and below zero; nothing below if no beneficiary has been paid.
  const ticks = useMemo(() => {
    const up = niceTicks(Math.max(0, ...points.map((p) => Math.max(p.wallets, p.beneficiaries))))
    const down = points.some((p) => p.beneficiaries > 0) ? up.slice(1).reverse().map((v) => -v) : []
    return [...down, ...up]
  }, [points])
  const total = data ? data.totalToWallets + data.totalToBeneficiaries : 0
  const received = data ? data.buckets.reduce((sum, b) => sum + b.inflow, 0) : 0
  const isEmpty = !data || total === 0
  const change = data?.changePercent ?? null

  return (
    <Card className="p-3.5 sm:p-6">
      <h2 className="text-[15px] font-semibold text-ink sm:text-base">Salary Allocation &amp; Split Cash Flow</h2>
      {/* On phones the total, the date range and the view toggle each take a full row. */}
      <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-3">
        <div className="w-full sm:w-auto sm:flex-1 sm:basis-36">
          <p className="text-xs text-muted">Total split</p>
          {query.isPending && <Skeleton className="mt-1.5 h-7 w-36 sm:h-8" />}
          <p className={cn('mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5', query.isPending && 'hidden')}>
            <span className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{data ? formatKobo(total) : '—'}</span>
            {change !== null && (
              <span className={cn('inline-flex items-center gap-1 text-[13px] font-medium', change >= 0 ? 'text-success-ink' : 'text-danger-ink')}>
                {change >= 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
                {change >= 0 ? '+' : ''}
                {change}% from last month
              </span>
            )}
          </p>
          {query.isPending && <Skeleton className="mt-2 h-3 w-40" />}
          {data && <p className="mt-0.5 text-xs text-muted">Salary received <span className="font-medium text-ink-soft">{formatKobo(received)}</span></p>}
        </div>
        <div className="w-full shrink-0 sm:w-[9.5rem]">
          <Select size="sm" aria-label="Date range" value={range} onValueChange={(v) => setRange(v as Range)} options={RANGES} />
        </div>
        <Segmented
          label="Chart or table"
          size="sm"
          fill
          value={view}
          onValueChange={setView}
          items={[
            { value: 'chart', label: 'Chart' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft sm:justify-end">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: WALLET_COLOR }} />
          Wallets {data ? formatKobo(data.totalToWallets) : ''}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: BENEFICIARY_COLOR }} />
          Beneficiaries {data ? formatKobo(data.totalToBeneficiaries) : ''}
        </li>
      </ul>

      <Refreshing key={view} busy={query.isPlaceholderData} className="tab-enter mt-4">
        {query.isPending ? (
          <div role="status" aria-label="Loading cash flow">
            <Skeleton className="h-[220px] rounded-[1rem] sm:h-[260px]" />
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} title="We couldn't load your cash flow" onRetry={() => void query.refetch()} className="py-10" />
        ) : isEmpty ? (
          <EmptyState icon={BarChart3} title="No cash flow yet" description="Once your salary is split, you will see where it went, month by month." className="py-10" />
        ) : view === 'table' ? (
          // It scrolls when there are many rows, so the keyboard has to be able to reach it.
          <div tabIndex={0} role="region" aria-label="Cash flow table" className="max-h-[220px] overflow-auto rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary-700 sm:max-h-[260px]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Cash flow by period</caption>
              <thead>
                <tr className="border-b border-line text-[13px] text-muted">
                  <th scope="col" className="py-2.5 pr-3 font-medium">Period</th>
                  {/* The two money columns share one width, with each heading and figure centred in it. */}
                  <th scope="col" className="w-[30%] px-2 py-2.5 text-center font-medium">Wallets</th>
                  <th scope="col" className="w-[30%] px-2 py-2.5 text-center font-medium">Beneficiaries</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.key} className="border-b border-line/70 last:border-0">
                    <th scope="row" className="py-2.5 pr-3 font-medium text-ink">{p.full}</th>
                    <td className="px-2 py-2.5 text-center tabular-nums">{formatKobo(p.wallets)}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{formatKobo(p.beneficiaries)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div role="img" aria-label={`Bar chart of salary moved to wallets, above the zero line, and to beneficiaries, below it. Total ${formatKobo(total)}. Switch to the table view for every value.`} className="h-[220px] w-full sm:h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%" stackOffset="sign">
                <CartesianGrid stroke="#ebebeb" strokeWidth={1} strokeDasharray="3 4" horizontal={false} />
                <XAxis dataKey="axis" tickLine={false} axisLine={false} tick={{ fill: '#626a78', fontSize: 12 }} interval="preserveStartEnd" />
                <YAxis width={56} ticks={ticks} domain={[ticks[0], ticks[ticks.length - 1]]} tickLine={false} axisLine={false} tick={{ fill: '#626a78', fontSize: 12 }} tickFormatter={(v: number) => formatCompactKobo(Math.abs(v))} />
                <ReferenceLine y={0} stroke="#9a9a9a" strokeDasharray="5 5" />
                <Tooltip content={CashTooltip} cursor={{ fill: 'rgb(10 122 197 / 0.05)', stroke: 'none' }} />
                <Bar
                  dataKey="wallets"
                  stackId="flow"
                  fill={WALLET_COLOR}
                  maxBarSize={44}
                  isAnimationActive={false}
                  shape={(bar: BarShapeProps) => <CapBar {...bar} color={WALLET_COLOR} solid={bar.index === points.length - 1} />}
                  activeBar={(bar: BarShapeProps) => <CapBar {...bar} color={WALLET_COLOR} solid />}
                />
                <Bar
                  dataKey="out"
                  stackId="flow"
                  fill={BENEFICIARY_COLOR}
                  maxBarSize={44}
                  isAnimationActive={false}
                  shape={(bar: BarShapeProps) => <CapBar {...bar} color={BENEFICIARY_COLOR} solid={bar.index === points.length - 1} />}
                  activeBar={(bar: BarShapeProps) => <CapBar {...bar} color={BENEFICIARY_COLOR} solid />}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Refreshing>
    </Card>
  )
}
