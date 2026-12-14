import { useState } from 'react'
import { History } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, ListSkeleton, Refreshing } from '@/components/ui/Feedback'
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

export function SplitRunsPanel() {
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const query = useSplitRuns({ page })

  if (query.isPending) {
    return (
      <LedgerSurface>
        <div className="px-3 sm:px-4">
          <ListSkeleton label="Loading split runs" />
        </div>
      </LedgerSurface>
    )
  }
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
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              <th scope="col" className="px-3 py-3 font-medium">Run</th>
              <th scope="col" className="px-3 py-3 font-medium">Date</th>
              <th scope="col" className="px-3 py-3 font-medium">Rules</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Amount split</th>
            </tr>
          </thead>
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
