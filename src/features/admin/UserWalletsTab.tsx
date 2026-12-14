import { useState } from 'react'
import { Wallet as WalletIcon } from 'lucide-react'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { WalletCard } from '@/features/destinations/WalletCard'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { LedgerTable } from '@/features/transactions/LedgerTable'
import { AdminTransactionModal } from './AdminTransactionModal'
import { useAdminWalletActivity, useAdminWallets, useEveryRule } from './api'
import { findRule } from './findRule'
import { LinkedRuleLine } from './LinkedRuleLine'

type Direction = 'all' | 'in' | 'out'

const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
]

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3'

function Wallets({ userId }: { userId: string }) {
  const wallets = useAdminWallets(userId)
  const rules = useEveryRule(userId)
  if (wallets.isPending) {
    return (
      <div role="status" aria-label="Loading wallets" className={GRID}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-44 rounded-[1.5rem]" />
        ))}
      </div>
    )
  }
  if (wallets.isError) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <ErrorState error={wallets.error} title="We couldn't load the wallets" onRetry={() => void wallets.refetch()} className="py-6" />
      </div>
    )
  }
  if (wallets.data.length === 0) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <EmptyState icon={WalletIcon} title="No wallets yet" description="Wallets this person creates appear here." />
      </div>
    )
  }
  return (
    <div className={GRID}>
      {wallets.data.map((wallet) => (
        <WalletCard key={wallet.id} wallet={wallet} footer={rules.isSuccess ? <LinkedRuleLine rule={findRule(rules.data, 'wallet', wallet)} /> : null} />
      ))}
    </div>
  )
}

export function UserWalletsTab({ userId }: { userId: string }) {
  const [direction, setDirection] = useState<Direction>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const query = useAdminWalletActivity(userId, { page, direction, search })
  const filtered = direction !== 'all' || search !== ''
  return (
    <>
      <Wallets userId={userId} />
      <LedgerTray
        title="All Wallet Activity"
        tools={
          <>
            <SearchBox
              label="Search wallet activity"
              placeholder="Search"
              className="sm:w-56"
              onSearch={(value) => {
                setSearch(value)
                setPage(1)
              }}
            />
            <Segmented
              label="Direction"
              size="sm"
              fill
              className="border border-line"
              value={direction}
              onValueChange={(value) => {
                setDirection(value)
                setPage(1)
              }}
              items={DIRECTIONS}
            />
          </>
        }
      >
        {query.data?.items.length === 0 && !filtered ? (
          <LedgerSurface>
            <EmptyState icon={WalletIcon} title="No wallet activity yet" description="Money moving in and out of wallets appears here." />
          </LedgerSurface>
        ) : (
          <LedgerTable
            query={query}
            onPageChange={setPage}
            onSelect={(item) => setOpen(item.reference ?? item.id)}
            emptyTitle="No matching activity"
            emptyDescription="Try another search or filter."
            caption="Wallet activity"
            noun="entries"
          />
        )}
        <AdminTransactionModal userId={userId} reference={open} onClose={() => setOpen(null)} />
      </LedgerTray>
    </>
  )
}
