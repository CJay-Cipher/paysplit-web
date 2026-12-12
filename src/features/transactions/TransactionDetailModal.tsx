import { useState } from 'react'
import { Check, Copy, FileText } from 'lucide-react'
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

export function TransactionDetailModal({ id, onClose }: Props) {
  const query = useTransaction(id)
  return (
    <Modal open={id !== null} onOpenChange={(open) => !open && onClose()} size="md" title="Transaction details" description="A record of this movement of money.">
      {query.isPending ? (
        <div role="status" aria-label="Loading transaction" className="flex flex-col gap-3">
          <Skeleton className="mx-auto h-10 w-48" />
          <Skeleton className="h-48 w-full rounded-[1rem]" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="We couldn't load this transaction" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <Details tx={query.data} onClose={onClose} />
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

function Details({ tx, onClose }: { tx: TransactionDetail; onClose: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    if (!tx.reference) return
    try {
      await navigator.clipboard.writeText(tx.reference)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("We couldn't copy that. Select the reference and copy it manually.")
    }
  }
  return (
    <div className="flex flex-col gap-5">
      <AmountHeadline tx={tx} />
      <DetailRows tx={tx} />
      <div className="flex flex-col gap-3 sm:flex-row">
        {tx.reference && (
          <Button variant="outline" fullWidth onClick={() => void copy()}>
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? 'Copied' : 'Copy reference'}
          </Button>
        )}
        <Button
          fullWidth
          onClick={() => {
            onClose()
            navigate(`/transactions/${tx.id}/receipt`)
          }}
        >
          <FileText className="size-4" aria-hidden /> View receipt
        </Button>
      </div>
    </div>
  )
}
