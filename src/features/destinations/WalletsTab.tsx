import { useState } from 'react'
import { Plus, Wallet as WalletIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { ActivityList } from './ActivityList'
import { useWalletActivity, useWallets } from './api'
import { WalletCard } from './WalletCard'

type Direction = 'all' | 'in' | 'out'

export function WalletsTab({ onCreate }: { onCreate: () => void }) {
  const wallets = useWallets()
  const [direction, setDirection] = useState<Direction>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const activity = useWalletActivity({ page, direction, search })

  return (
    <div className="flex flex-col gap-6">
      {wallets.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading wallets">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-4 rounded-[1.5rem] border border-line bg-surface p-3.5 shadow-card sm:p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-full sm:size-11" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
              <Skeleton className="h-10 w-32 sm:h-11" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : wallets.isError ? (
        <Card>
          <ErrorState error={wallets.error} onRetry={() => void wallets.refetch()} />
        </Card>
      ) : wallets.data.length === 0 ? (
        <Card>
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
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {wallets.data.map((w) => (
            <li key={w.id} className="contents">
              <WalletCard wallet={w} />
            </li>
          ))}
        </ul>
      )}

      <Card className="p-3 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-[15px] font-semibold sm:text-lg">All Wallet Activity</h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Segmented
              label="Filter activity"
              size="sm"
              fill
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
            <SearchBox
              label="Search wallet activity"
              placeholder="Search activity"
              className="sm:w-64"
              onSearch={(v) => {
                setSearch(v)
                setPage(1)
              }}
            />
          </div>
        </div>
        <ActivityList
          query={activity}
          onPageChange={setPage}
          emptyTitle={search ? 'No matching activity' : 'No activity yet'}
          emptyDescription={search ? 'Try a different search.' : 'Money moving in and out of your wallets will show up here.'}
        />
      </Card>
    </div>
  )
}
