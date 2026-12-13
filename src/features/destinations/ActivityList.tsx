import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, ReceiptText } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { cn } from '@/lib/cn'
import type { Paged } from './api'
import type { ActivityItem } from './types'

interface ActivityListProps {
  query: UseQueryResult<Paged<ActivityItem>>
  onPageChange: (page: number) => void
  emptyTitle: string
  emptyDescription: string
  /** Hide the "destination" column when it would repeat the page title */
  showSubtitle?: boolean
  /** Dashboard preview: no pagination footer */
  compact?: boolean
  /** Makes each row open something (e.g. a detail modal) */
  onSelect?: (item: ActivityItem) => void
  noun?: string
}

function Amount({ item }: { item: ActivityItem }) {
  const out = item.direction === 'out'
  return (
    <span className={cn('font-semibold tabular-nums', out ? 'text-danger-ink' : 'text-success-ink')}>
      {formatKobo(out ? -item.amount : item.amount, { signed: true })}
    </span>
  )
}

function DirectionIcon({ direction }: { direction: ActivityItem['direction'] }) {
  const out = direction === 'out'
  return (
    <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', out ? 'bg-danger-tint text-danger-ink' : 'bg-success-tint text-success-ink')}>
      {out ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownLeft className="size-4" aria-hidden />}
      <span className="sr-only">{out ? 'Money out' : 'Money in'}</span>
    </span>
  )
}

export function ActivityList({ query, onPageChange, emptyTitle, emptyDescription, showSubtitle = true, compact = false, onSelect, noun = 'activity entries' }: ActivityListProps) {
  if (query.isPending) return <ListSkeleton label="Loading activity" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  const { items, pagination } = query.data
  if (items.length === 0) return <EmptyState icon={ReceiptText} title={emptyTitle} description={emptyDescription} />

  return (
    <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')} aria-busy={query.isPlaceholderData}>
      {/* Tablet and desktop: table */}
      <table className="hidden w-full text-left text-sm md:table">
        <caption className="sr-only">Activity</caption>
        <thead>
          <tr className="border-b border-line text-[13px] text-muted">
            <th scope="col" className="px-3 py-3 font-medium">Description</th>
            <th scope="col" className="px-3 py-3 font-medium">Reference</th>
            <th scope="col" className="px-3 py-3 font-medium">Date</th>
            <th scope="col" className="px-3 py-3 font-medium">Status</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-line/70 transition-colors last:border-0 hover:bg-primary-50/60">
              <td className="px-3 py-3.5">
                <div className="flex items-center gap-3">
                  <DirectionIcon direction={item.direction} />
                  <div className="min-w-0">
                    {onSelect ? (
                      <button type="button" onClick={() => onSelect(item)} aria-label={`View details: ${item.title}`} className="block max-w-full truncate rounded text-left font-medium text-ink hover:text-action-ink hover:underline">
                        {item.title}
                      </button>
                    ) : (
                      <p className="truncate font-medium text-ink">{item.title}</p>
                    )}
                    {showSubtitle && item.subtitle && <p className="truncate text-[13px] text-muted">{item.subtitle}</p>}
                  </div>
                </div>
              </td>
              <td className="max-w-[160px] truncate px-3 py-3.5 text-muted">{item.reference ?? '—'}</td>
              <td className="whitespace-nowrap px-3 py-3.5 text-muted">{formatDateTime(item.createdAt)}</td>
              <td className="px-3 py-3.5">
                <StatusBadge status={item.status} />
              </td>
              <td className="whitespace-nowrap px-3 py-3.5 text-right">
                <Amount item={item} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Phone: stacked cards */}
      <ul className="flex flex-col divide-y divide-line md:hidden">
        {items.map((item) => compact ? (
          // The dashboard preview: two lines a row, amount and status on the right.
          <li key={item.id} className="flex items-center gap-3 py-3">
            <DirectionIcon direction={item.direction} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{item.title}</p>
              <p className="truncate text-xs text-muted">{[formatDate(item.createdAt), showSubtitle && item.subtitle].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 text-sm">
              <Amount item={item} />
              <StatusBadge status={item.status} />
            </div>
          </li>
        ) : (
          <li key={item.id} className="flex items-start gap-3 py-3.5 transition-colors">
            <DirectionIcon direction={item.direction} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                {onSelect ? (
                  <button type="button" onClick={() => onSelect(item)} aria-label={`View details: ${item.title}`} className="min-w-0 truncate rounded text-left text-sm font-medium text-ink hover:text-action-ink">
                    {item.title}
                  </button>
                ) : (
                  <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                )}
                <Amount item={item} />
              </div>
              {showSubtitle && item.subtitle && <p className="truncate text-[13px] text-muted">{item.subtitle}</p>}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                <span>{formatDateTime(item.createdAt)}</span>
                <StatusBadge status={item.status} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!compact && <Pagination info={pagination} onPageChange={onPageChange} noun={noun} />}
    </div>
  )
}
