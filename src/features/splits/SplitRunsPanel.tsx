import { useState } from 'react'
import { History } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, Refreshing, Skeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { useSplitRuns } from './api'
import { OutcomeBadge } from './OutcomeBadge'
import { SplitRunDetailModal } from './SplitRunDetailModal'
import type { SplitRun } from './normalize'

const triggerLabel = (t: SplitRun['trigger']) => (t === 'manual' ? 'Run now' : t === 'scheduled' ? 'Payday' : 'Split run')
const counts = (r: SplitRun) =>
  r.applied !== null ? `${r.applied} applied${r.skipped ? `, ${r.skipped} skipped` : ''}` : r.skipped === null ? '-' : r.skipped ? `${r.skipped} skipped` : 'None skipped'

/** The column names, shared by the table and its skeleton so the two cannot drift apart. */
function RunsHead() {
  return (
    <thead>
      <tr className="border-b border-line text-[13px] text-muted">
        <th scope="col" className="px-3 py-3 font-medium">Run</th>
        <th scope="col" className="px-3 py-3 font-medium">Date</th>
        <th scope="col" className="px-3 py-3 font-medium">Rules</th>
        <th scope="col" className="px-3 py-3 font-medium">Status</th>
        <th scope="col" className="px-3 py-3 text-right font-medium">Amount split</th>
      </tr>
    </thead>
  )
}

const PLACEHOLDERS = [0, 1, 2, 3, 4]

/** Rows shaped like the runs (a table from tablet width, stacked on phones), so nothing jumps when they arrive. */
function SplitRunsSkeleton() {
  return (
    <LedgerSurface>
      <div role="status" aria-label="Loading split runs">
        <table aria-hidden className="hidden w-full text-left text-sm md:table">
          <RunsHead />
          <tbody>
            {PLACEHOLDERS.map((i) => (
              <tr key={i} className="border-b border-line last:border-0">
                <td className="px-3 py-3.5"><Skeleton className="h-3.5 w-16" /></td>
                <td className="px-3 py-3.5"><Skeleton className="h-3.5 w-36" /></td>
                <td className="px-3 py-3.5"><Skeleton className="h-3.5 w-20" /></td>
                <td className="px-3 py-3.5"><Skeleton className="h-6 w-24 rounded-full" /></td>
                <td className="px-3 py-3.5"><Skeleton className="ml-auto h-3.5 w-20" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul aria-hidden className="flex flex-col divide-y divide-line md:hidden">
          {PLACEHOLDERS.map((i) => (
            <li key={i} className="flex flex-col gap-1.5 px-3 py-3.5">
              <div className="flex h-5 items-center justify-between gap-3">
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </LedgerSurface>
  )
}

export function SplitRunsPanel() {
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const query = useSplitRuns({ page })

  if (query.isPending) return <SplitRunsSkeleton />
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
        <EmptyState icon={History} title="No split runs yet" description="Each time your salary is split, automatically on payday or with Run split now, it is recorded here." />
      </LedgerSurface>
    )
  }

  return (
    <Refreshing busy={query.isPlaceholderData}>
      <LedgerSurface>
        <table className="hidden w-full text-left text-sm md:table">
          <caption className="sr-only">Split runs</caption>
          <RunsHead />
          <tbody>
            {items.map((r) => (
              // As in the transactions table, the whole row opens; the name is the button for the keyboard.
              <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-line last:border-0 hover:bg-primary-50/50">
                <td className="px-3 py-3.5">
                  <button type="button" aria-label={`View ${triggerLabel(r.trigger)} from ${formatDateTime(r.createdAt)}`} className="rounded font-medium text-ink hover:text-action-ink hover:underline">
                    {triggerLabel(r.trigger)}
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-muted">{formatDateTime(r.createdAt)}</td>
                <td className="px-3 py-3.5 text-muted">{counts(r)}</td>
                <td className="px-3 py-3.5">
                  <OutcomeBadge run={r} />
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums">{r.totalAmount === null ? '-' : formatKobo(r.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="flex flex-col divide-y divide-line md:hidden">
          {items.map((r) => (
            <li key={r.id} className="px-3 py-3.5">
              <button type="button" onClick={() => setOpenId(r.id)} aria-label={`View ${triggerLabel(r.trigger)} from ${formatDateTime(r.createdAt)}`} className="flex w-full flex-col gap-1.5 text-left">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-ink">{triggerLabel(r.trigger)}</span>
                  <span className="text-[13px] font-semibold tabular-nums">{r.totalAmount === null ? '-' : formatKobo(r.totalAmount)}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  <span>{formatDateTime(r.createdAt)}</span>
                  <Badge tone="neutral">{counts(r)}</Badge>
                  <OutcomeBadge run={r} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </LedgerSurface>
      <div className="px-2 pb-1">
        <Pagination info={pagination} onPageChange={setPage} noun="split runs" />
      </div>
      <SplitRunDetailModal id={openId} onClose={() => setOpenId(null)} />
    </Refreshing>
  )
}
