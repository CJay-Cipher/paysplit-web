import { AlertTriangle } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useSplitRun } from './api'
import { readableReason, type SplitRunDetail } from './normalize'

export function SplitRunDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const query = useSplitRun(id)
  const run = query.data
  return (
    <Modal open={id !== null} onOpenChange={(open) => !open && onClose()} size="lg" align="left" title="Split run" description={run ? formatDateTime(run.createdAt) : 'What happened when your salary was split.'}>
      {query.isPending ? (
        <div role="status" aria-label="Loading split run" className="flex flex-col gap-3">
          <Skeleton className="h-16 w-full rounded-[1rem]" />
          <Skeleton className="h-40 w-full rounded-[1rem]" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="We couldn't load this split run" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <RunBody run={query.data} />
      )}
    </Modal>
  )
}

function RunBody({ run }: { run: SplitRunDetail }) {
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-3 gap-3 rounded-[1rem] bg-panel p-4 text-sm">
        <div>
          <dt className="text-muted">Amount split</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-ink">{run.totalAmount === null ? '-' : formatKobo(run.totalAmount)}</dd>
        </div>
        <div>
          <dt className="text-muted">Rules applied</dt>
          <dd className="mt-0.5 font-semibold text-ink">{run.applied ?? run.transactions.length}</dd>
        </div>
        <div>
          <dt className="text-muted">Status</dt>
          <dd className="mt-1">
            <StatusBadge status={run.status} />
          </dd>
        </div>
      </dl>

      <section aria-labelledby="run-moves">
        <h3 id="run-moves" className="mb-2 text-sm font-semibold text-ink">Money moved</h3>
        {run.transactions.length === 0 ? (
          <p className="rounded-[1rem] bg-panel p-4 text-sm text-muted">No transfers were made in this run.</p>
        ) : (
          <ul className="divide-y divide-line rounded-[1rem] border border-line">
            {run.transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{t.subtitle ?? t.title}</span>
                  {t.subtitle && t.title !== t.subtitle && <span className="block truncate text-[13px] text-muted">{t.title}</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-ink">{formatKobo(t.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {run.skippedRules.length > 0 && (
        <section aria-labelledby="run-skipped">
          <h3 id="run-skipped" className="mb-2 text-sm font-semibold text-ink">Skipped rules</h3>
          <ul className="flex flex-col gap-2">
            {run.skippedRules.map((s, i) => (
              <li key={`${s.name}-${i}`} className="flex items-start gap-2.5 rounded-[1rem] bg-warning-tint px-4 py-3 text-sm text-warning-ink">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  <span className="font-medium">{s.name}</span>: {readableReason(s.reason)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
