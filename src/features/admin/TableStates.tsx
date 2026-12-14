import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import { EmptyState, ErrorState, Refreshing } from '@/components/ui/Feedback'
import type { Paged } from '@/features/destinations/api'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'

interface Props<T> {
  query: UseQueryResult<Paged<T>>
  icon: LucideIcon
  emptyTitle: string
  emptyDescription: string
  /** Each table's own shape while it loads (see TableSkeleton) */
  skeleton: ReactNode
  emptyAction?: ReactNode
  children: (data: Paged<T>) => ReactNode
}

/** The loading, error and empty states every admin table shares, on the ledger's white sheet. */
export function TableStates<T>({ query, icon, emptyTitle, emptyDescription, emptyAction, skeleton, children }: Props<T>) {
  if (query.isPending) return <LedgerSurface>{skeleton}</LedgerSurface>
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
