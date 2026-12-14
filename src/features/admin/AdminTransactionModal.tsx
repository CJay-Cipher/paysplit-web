import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { TransactionFacts } from '@/features/transactions/TransactionDetailModal'
import { useAdminTransaction } from './api'

interface Props {
  userId: string
  /** The transaction to show; null keeps the dialog closed */
  reference: string | null
  onClose: () => void
}

/** One of a person's transactions, with the provider's reference. */
export function AdminTransactionModal({ userId, reference, onClose }: Props) {
  const query = useAdminTransaction(userId, reference)
  return (
    <Modal open={reference !== null} onOpenChange={(open) => !open && onClose()} size="md" placement="top-right" align="left" title="Transaction details" focusableBody>
      {query.isPending ? (
        <div role="status" aria-label="Loading transaction" className="flex flex-col gap-2 rounded-2xl bg-panel p-2">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="We couldn't load this transaction" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <TransactionFacts tx={query.data} extra={[['Provider reference', query.data.providerReference && <span className="break-all">{query.data.providerReference}</span>]]} />
      )}
    </Modal>
  )
}
