import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { ActivityList } from '@/features/destinations/ActivityList'
import { useTransactions } from '@/features/transactions/api'

type Filter = 'all' | 'wallet' | 'beneficiary'

export function RecentActivityCard() {
  const [type, setType] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const query = useTransactions({ page: 1, limit: 6, type, search })
  const searching = search.length > 0

  return (
    <Card className="p-3.5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-[15px] font-semibold text-ink sm:text-base">Recent Activity &amp; Splits</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBox label="Search recent activity" placeholder="Search activity" onSearch={setSearch} className="sm:w-56" />
          <Segmented
            label="Activity type"
            size="sm"
            fill
            value={type}
            onValueChange={setType}
            items={[
              { value: 'all', label: 'All' },
              { value: 'wallet', label: 'Wallets' },
              { value: 'beneficiary', label: 'Beneficiaries' },
            ]}
          />
        </div>
      </div>
      <div className="mt-3">
        <ActivityList
          query={query}
          compact
          onPageChange={() => undefined}
          emptyTitle={searching ? 'No matching activity' : 'No activity yet'}
          emptyDescription={searching ? 'Try a different name or reference.' : 'Salary credits and splits will show up here as they happen.'}
        />
      </div>
      <div className="mt-2 flex justify-end border-t border-line pt-3">
        <Link to="/transactions" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-action-ink hover:bg-primary-50">
          View Full Ledger <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  )
}
