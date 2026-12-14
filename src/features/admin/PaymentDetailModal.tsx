import { useState } from 'react'
import { Check, Copy, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { formatKobo } from '@/lib/money'
import { useSalaryPayment } from './api'
import { PaymentRows } from './PaymentRows'
import { SplitBreakdown } from './SplitBreakdown'

function CopyReference({ value, label }: { value: string; label: string }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Reference copied.')
    } catch {
      toast.error("We couldn't copy that. Select the reference and copy it manually.")
    }
  }
  return (
    <span className="inline-flex items-center justify-end gap-1">
      <span className="break-all">{value}</span>
      <button type="button" onClick={() => void copy()} aria-label={label} className="-my-2 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-primary-50 hover:text-action-ink">
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </button>
    </span>
  )
}

/** One salary payment: the amount, who it was for, the provider's reference and what the split did with it. */
export function PaymentDetailModal({ reference, onClose }: { reference: string | null; onClose: () => void }) {
  const query = useSalaryPayment(reference)
  const payment = query.data
  return (
    <Modal
      open={reference !== null}
      onOpenChange={(open) => !open && onClose()}
      size="md"
      placement="top-right"
      align="left"
      title="Salary payment"
      footer={
        payment && (
          <Link
            to={`/admin/receipts/${encodeURIComponent(payment.reference)}`}
            className="flex h-11 items-center justify-center gap-2 rounded-control text-sm font-medium text-action-ink hover:bg-primary-50 sm:ml-auto sm:w-fit sm:px-5"
          >
            <Upload className="size-4" aria-hidden /> Export receipt
          </Link>
        )
      }
    >
      {query.isPending ? (
        <div role="status" aria-label="Loading payment" className="flex flex-col gap-2 rounded-2xl bg-panel p-2">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="We couldn't load this payment" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl bg-panel p-2">
          <div className="rounded-xl border border-line bg-surface">
            <div className="flex flex-col items-center gap-2 border-b border-line px-4 py-5 text-center">
              <p className="text-sm text-ink-soft">{query.data.status === 'success' ? 'Salary received' : 'Salary amount'}</p>
              <p className="font-display text-[32px] font-bold leading-none tracking-tight tabular-nums text-ink">{formatKobo(query.data.amount)}</p>
              <StatusBadge status={query.data.status} />
            </div>
            <PaymentRows
              payment={query.data}
              className="px-4 py-2"
              reference={(value, label) => <CopyReference value={value} label={label} />}
              person={
                query.data.userId ? (
                  <Link to={`/admin/users/${query.data.userId}`} className="text-action-ink hover:underline">
                    {query.data.name}
                  </Link>
                ) : (
                  query.data.name
                )
              }
            />
          </div>
          <SplitBreakdown payment={query.data} />
        </div>
      )}
    </Modal>
  )
}
