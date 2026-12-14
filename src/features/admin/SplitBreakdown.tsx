import { StatusBadge } from '@/components/ui/Badge'
import { formatKobo } from '@/lib/money'
import type { SalaryPaymentDetail } from './types'

/** What each split rule did with this salary, when the API sends it. */
export function SplitBreakdown({ payment }: { payment: SalaryPaymentDetail }) {
  return (
    <section aria-label="Split results" className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <h3 className="font-semibold text-ink">Split results</h3>
      {payment.splits.length === 0 ? (
        <p className="mt-1 text-muted">No split results were returned for this payment.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {payment.splits.map((line, i) => (
            <li key={i} className="py-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-medium text-ink">{line.name}</p>
                  {line.destination && line.destination !== line.name && <p className="break-words text-xs text-muted">{line.destination}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {line.allocated !== null && <span className="whitespace-nowrap font-semibold tabular-nums text-ink">{formatKobo(line.allocated)}</span>}
                  <StatusBadge status={line.status} />
                </div>
              </div>
              {(line.requested !== null || line.reason) && (
                <p className="mt-1 text-xs text-muted">{[line.requested !== null ? `Asked for ${formatKobo(line.requested)}` : null, line.reason].filter(Boolean).join(' · ')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {payment.remaining !== null && (
        <p className="flex justify-between gap-3 border-t border-line pt-2.5">
          <span className="text-muted">Left in the salary account</span>
          <span className="font-semibold tabular-nums text-ink">{formatKobo(payment.remaining)}</span>
        </p>
      )}
    </section>
  )
}
