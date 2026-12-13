import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, ReceiptText } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, Refreshing, Skeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import type { Paged } from '@/features/destinations/api'
import type { ActivityItem } from '@/features/destinations/types'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { LedgerSurface } from './LedgerSurface'
import type { TransactionType } from './normalize'

/** A transaction, or a wallet or recipient history row (which has no type). */
type Row = ActivityItem & { type?: TransactionType }

interface Props {
  query: UseQueryResult<Paged<Row>>
  onPageChange: (page: number) => void
  onSelect: (item: Row) => void
  emptyTitle: string
  emptyDescription: string
  /** What the table holds, for screen readers and the page count */
  caption?: string
  noun?: string
}

const TYPE_LABEL: Record<TransactionType, string | null> = { wallet: 'Wallet', beneficiary: 'Beneficiary', salary: 'Salary', other: null }

const typeLabel = (t: Row) => (t.type ? TYPE_LABEL[t.type] : null)

/** Money in is green; money out is blue to your own wallets and red to other people, as the design has it. */
const toneOf = (t: Row) => (t.direction === 'in' ? 'in' : t.type === 'wallet' ? 'wallet' : 'out')
const AMOUNT = { in: 'text-success-ink', wallet: 'text-action-ink', out: 'text-danger-ink' }
const MARK = { in: 'bg-success-tint text-success-ink', wallet: 'bg-primary-50 text-action-ink', out: 'bg-danger-tint text-danger-ink' }

function Mark({ item }: { item: Row }) {
  const Icon = item.direction === 'in' ? ArrowDownLeft : ArrowUpRight
  return (
    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', MARK[toneOf(item)])}>
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{item.direction === 'in' ? 'Money in' : 'Money out'}</span>
    </span>
  )
}

function Amount({ item }: { item: Row }) {
  return <span className={cn('font-semibold tabular-nums', AMOUNT[toneOf(item)])}>{formatKobo(item.direction === 'out' ? -item.amount : item.amount, { signed: true })}</span>
}

/** Rows shaped like the table, so nothing jumps when the history arrives. */
function LedgerSkeleton() {
  return (
    <LedgerSurface>
      <div role="status" aria-label="Loading activity" className="divide-y divide-line">
        <div className="hidden px-4 py-3.5 md:block">
          <Skeleton className="h-3.5 w-1/3" />
        </div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-3.5 sm:px-4">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-48 max-w-full" />
              <Skeleton className="h-3 w-28 md:hidden" />
            </div>
            <Skeleton className="hidden h-6 w-20 md:block" />
            <Skeleton className="hidden h-3.5 w-32 lg:block" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </LedgerSurface>
  )
}

export function LedgerTable({ query, onPageChange, onSelect, emptyTitle, emptyDescription, caption = 'Transactions', noun }: Props) {
  if (query.isPending) return <LedgerSkeleton />
  if (query.isError) {
    return (
      <LedgerSurface>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </LedgerSurface>
    )
  }
  const { items, pagination } = query.data
  if (items.length === 0) {
    return (
      <LedgerSurface>
        <EmptyState icon={ReceiptText} title={emptyTitle} description={emptyDescription} />
      </LedgerSurface>
    )
  }

  return (
    <Refreshing busy={query.isPlaceholderData}>
      <LedgerSurface>
        {/* Tablet and desktop: table. Reference and date join at desktop width. */}
        <table className="hidden w-full text-left text-sm md:table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Reference</th>
              <th scope="col" className="px-4 py-3 font-medium">Destination</th>
              <th scope="col" className="px-3 py-3 font-medium">Category</th>
              <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Date</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Amount</th>
              <th scope="col" className="w-10">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const name = item.subtitle ?? item.title
              const category = item.category ?? typeLabel(item)
              return (
                // The whole row opens the details; the name is the button for keyboard and screen readers.
                <tr key={item.id} onClick={() => onSelect(item)} className="cursor-pointer border-b border-line last:border-0 hover:bg-primary-50/50">
                  <td title={item.reference ?? undefined} className="hidden max-w-[180px] truncate px-4 py-3 text-ink-soft lg:table-cell">{item.reference ?? '—'}</td>
                  <td className="w-full max-w-0 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Mark item={item} />
                      <div className="min-w-0">
                        <button type="button" aria-label={`View details: ${name}`} className="block max-w-full truncate rounded text-left font-medium text-ink focus-visible:outline-2 focus-visible:outline-solid">
                          {name}
                        </button>
                        {item.title !== name && <p className="truncate text-xs text-muted">{item.title}</p>}
                        <p className="truncate text-xs text-muted lg:hidden">{formatDateTime(item.createdAt)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {category ? <span className="inline-block max-w-[140px] truncate rounded-lg border border-line bg-panel px-2.5 py-1 align-middle text-xs text-ink-soft">{category}</span> : <span className="text-muted">—</span>}
                  </td>
                  <td className="hidden whitespace-nowrap px-3 py-3 text-ink-soft lg:table-cell">{formatDateTime(item.createdAt)}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <Amount item={item} />
                  </td>
                  <td className="pr-3 text-ink-soft">
                    <ChevronRight className="size-4" aria-hidden />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Phone: two lines a row, amount and status on the right */}
        <ul className="flex flex-col divide-y divide-line md:hidden">
          {items.map((item) => {
            const name = item.subtitle ?? item.title
            return (
              <li key={item.id} className="relative flex items-center gap-3 px-3 py-3 active:bg-gray-50">
                <Mark item={item} />
                <div className="min-w-0 flex-1">
                  {/* The button stretches over the row, so a tap anywhere on it opens the details. */}
                  <button type="button" onClick={() => onSelect(item)} aria-label={`View details: ${name}`} className="block max-w-full truncate rounded text-left text-sm font-medium text-ink after:absolute after:inset-0">
                    {name}
                  </button>
                  <p className="truncate text-xs text-muted">{[formatDate(item.createdAt), item.category ?? typeLabel(item)].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-[13px]">
                  <Amount item={item} />
                  <StatusBadge status={item.status} />
                </div>
              </li>
            )
          })}
        </ul>
      </LedgerSurface>
      <div className="px-2 pb-1">
        <Pagination info={pagination} onPageChange={onPageChange} noun={noun} />
      </div>
    </Refreshing>
  )
}
