import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import { EmptyState, ErrorState, ListSkeleton, Refreshing } from '@/components/ui/Feedback'
import type { Paged } from '@/features/destinations/api'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'

interface Props<T> {
  query: UseQueryResult<Paged<T>>
  icon: LucideIcon
  emptyTitle: string
  emptyDescription: string
  loadingLabel: string
  emptyAction?: ReactNode
  skeletonRows?: number
  children: (data: Paged<T>) => ReactNode
}

/** The loading, error and empty states every admin table shares, on the ledger's white sheet. */
export function TableStates<T>({ query, icon, emptyTitle, emptyDescription, emptyAction, loadingLabel, skeletonRows = 5, children }: Props<T>) {
  if (query.isPending) {
    return (
      <LedgerSurface>
        <div className="px-3 sm:px-4">
          <ListSkeleton rows={skeletonRows} label={loadingLabel} />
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
  if (query.data.items.length === 0) {
    return (
      <LedgerSurface>
        <EmptyState icon={icon} title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </LedgerSurface>
    )
  }
  return <Refreshing busy={query.isPlaceholderData}>{children(query.data)}</Refreshing>
}
