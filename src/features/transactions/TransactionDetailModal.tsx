import { useState } from 'react'
import { Check, Copy, Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useTransaction } from './api'
import type { TransactionDetail } from './normalize'

interface Props {
  /** Transaction id to show; null keeps the dialog closed */
  id: string | null
  onClose: () => void
}

/** The panel under the avatar, as the design has it: the amount first, then who, what kind, when and the reference. */
export function TransactionDetailModal({ id, onClose }: Props) {
  const query = useTransaction(id)
  const navigate = useNavigate()
  const tx = query.data
  return (
    <Modal
      open={id !== null}
      onOpenChange={(open) => !open && onClose()}
      size="md"
      placement="top-right"
      align="left"
      compact
      title="Transaction details"
      footer={
        tx && (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              className="max-sm:w-full"
              onClick={() => {
                onClose()
                navigate(`/transactions/${tx.id}/receipt`)
              }}
            >
              <Upload className="size-4" aria-hidden /> Export receipt
            </Button>
          </div>
        )
      }
    >
      {query.isPending ? (
        <div role="status" aria-label="Loading transaction" className="flex flex-col gap-2">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="We couldn't load this transaction" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <TransactionFacts tx={query.data} />
      )}
    </Modal>
  )
}

export function DetailRows({ tx }: { tx: TransactionDetail }) {
  const rows: [string, React.ReactNode][] = [
    ['Reference', tx.reference ?? '-'],
    ['Date', formatDateTime(tx.createdAt)],
    ['Description', tx.description ?? tx.title],
    ...(tx.from ? ([['From', tx.from]] as [string, React.ReactNode][]) : []),
    ...([tx.to, tx.toBank, tx.toAccount].some(Boolean) ? ([['To', [tx.to, tx.toBank, tx.toAccount].filter(Boolean).join(' · ')]] as [string, React.ReactNode][]) : []),
    ...(tx.ruleName ? ([['Split rule', tx.ruleName]] as [string, React.ReactNode][]) : []),
    ...(tx.fee !== null ? ([['Fee', formatKobo(tx.fee)]] as [string, React.ReactNode][]) : []),
    ['Status', <StatusBadge key="s" status={tx.status} />],
    ...(tx.failureReason ? ([['Reason', tx.failureReason]] as [string, React.ReactNode][]) : []),
  ]
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-6 border-b border-line py-3 last:border-0 print:border-gray-300">
          <dt className="shrink-0 text-sm text-muted print:text-gray-700">{label}</dt>
          <dd className="min-w-0 break-words text-right text-sm font-medium text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function AmountHeadline({ tx, className }: { tx: TransactionDetail; className?: string }) {
  const out = tx.direction === 'out'
  return (
    <div className={cn('text-center', className)}>
      <p className="text-sm text-muted print:text-gray-700">{out ? 'Money out' : 'Money in'}</p>
      <p className={cn('mt-1 text-[32px] font-semibold leading-tight tracking-tight', out ? 'text-ink' : 'text-success-ink', 'print:text-black')}>
        {formatKobo(out ? -tx.amount : tx.amount, { signed: true })}
      </p>
    </div>
  )
}

const DESTINATION_TYPE = { wallet: 'Wallet', beneficiary: 'Beneficiary', salary: 'Salary account', other: null }

/** The amount and everything known about one transaction. `extra` adds rows the caller has. */
export function TransactionFacts({ tx, extra = [] }: { tx: TransactionDetail; extra?: [string, React.ReactNode][] }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async (reference: string) => {
    try {
      await navigator.clipboard.writeText(reference)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Reference copied.')
    } catch {
      toast.error("We couldn't copy that. Select the reference and copy it manually.")
    }
  }

  // "Disbursed" or "received" would be untrue for money that is still pending, or failed.
  const settled = tx.status === 'success'
  const heading = !settled ? 'Amount' : tx.direction === 'out' ? 'Total disbursed amount' : 'Amount received'
  const destination = tx.to ?? tx.title
  const bank = [tx.toBank, tx.toAccount].filter(Boolean).join(' · ')
  const reference = tx.reference
  const rows: [string, React.ReactNode][] = [
    ['Recipient / Destination', destination],
    ['Destination type', DESTINATION_TYPE[tx.type]],
    ['Bank', bank || null],
    ['From', tx.from],
    ['Description', tx.description !== destination ? tx.description : null],
    ['Split rule', tx.ruleName],
    ['Fee', tx.fee !== null ? formatKobo(tx.fee) : null],
    ['Timestamp', formatDateTime(tx.createdAt)],
    [
      'Settlement reference',
      reference && (
        <span className="inline-flex items-center justify-end gap-1">
          <span className="break-all">{reference}</span>
          <button type="button" onClick={() => void copy(reference)} aria-label="Copy reference" className="-my-2 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-primary-50 hover:text-action-ink">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          </button>
        </span>
      ),
    ],
    ...extra,
    ['Reason', tx.failureReason],
  ]

  return (
    // One bordered card: a second frame around it only took width from the facts.
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex flex-col items-center gap-1.5 border-b border-line px-3 py-3 text-center sm:py-4">
        <p className="text-sm text-ink-soft">{heading}</p>
        <p className="font-display text-[28px] font-bold leading-none tracking-tight tabular-nums text-ink sm:text-[32px]">{formatKobo(tx.amount)}</p>
        <StatusBadge status={tx.status} />
      </div>
      <dl className="px-3 py-1 text-sm sm:py-1.5">
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-0.5 py-1.5 sm:py-2">
                <dt className="text-muted">{label}</dt>
                <dd className="ml-auto min-w-0 break-words text-right font-medium text-ink">{value}</dd>
              </div>
            ),
        )}
      </dl>
    </div>
  )
}
