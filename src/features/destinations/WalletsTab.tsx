import { useState } from 'react'
import { Plus, Wallet as WalletIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { LedgerTable } from '@/features/transactions/LedgerTable'
import { TransactionDetailModal } from '@/features/transactions/TransactionDetailModal'
import { useWalletActivity, useWallets } from './api'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { WalletCard } from './WalletCard'

type Direction = 'all' | 'in' | 'out'

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
const FRAME = 'rounded-[1.5rem] border border-line bg-surface'

export function WalletsTab({ onCreate }: { onCreate: () => void }) {
  const wallets = useWallets()
  const [direction, setDirection] = useState<Direction>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const activity = useWalletActivity({ page, direction, search })

  return (
    <>
      {wallets.isPending ? (
        <div className={GRID} role="status" aria-label="Loading wallets">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`flex flex-col gap-4 p-4 sm:p-5 ${FRAME}`}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-11 shrink-0 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-3/5" />
                  <Skeleton className="h-3 w-2/5" />
                </div>
                <Skeleton className="h-6 w-24" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="mt-1 h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : wallets.isError ? (
        <div className={FRAME}>
          <ErrorState error={wallets.error} onRetry={() => void wallets.refetch()} />
        </div>
      ) : wallets.data.length === 0 ? (
        <div className={FRAME}>
          <EmptyState
            icon={WalletIcon}
            title="No wallet yet"
            description="Create a wallet to start setting money aside from every salary, for rent, savings or anything you plan for."
            action={
              <Button onClick={onCreate}>
                <Plus className="size-4" aria-hidden /> Create Wallet
              </Button>
            }
          />
        </div>
      ) : (
        <ul className={GRID}>
          {wallets.data.map((w) => (
            <li key={w.id} className="contents">
              <WalletCard wallet={w} />
            </li>
          ))}
        </ul>
      )}

      <LedgerTray
        title="All Wallet Activity"
        tools={
          <>
            <SearchBox
              label="Search wallet activity"
              placeholder="Search"
              className="sm:w-56"
              onSearch={(v) => {
                setSearch(v)
                setPage(1)
              }}
            />
            <Segmented
              label="Filter activity"
              fill
              className="border border-line"
              value={direction}
              onValueChange={(v) => {
                setDirection(v)
                setPage(1)
              }}
              items={[
                { value: 'all', label: 'All' },
                { value: 'in', label: 'Money in' },
                { value: 'out', label: 'Money out' },
              ]}
            />
          </>
        }
      >
        <LedgerTable
          query={activity}
          onPageChange={setPage}
          onSelect={(item) => setOpenId(item.id)}
          caption="Wallet activity"
          noun="activity entries"
          emptyTitle={search ? 'No matching activity' : 'No activity yet'}
          emptyDescription={search ? 'Try a different search.' : 'Money moving in and out of your wallets will show up here.'}
        />
      </LedgerTray>
      <TransactionDetailModal id={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
