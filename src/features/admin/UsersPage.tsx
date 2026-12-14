import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { useAdminUsers, useOverview } from './api'
import { PaySalaryModal } from './PaySalaryModal'
import type { AdminUser } from './types'
import { UsersTable } from './UsersTable'
import { UserTiles } from './UserTiles'
import type { Verification } from './userFigures'

const FILTERS: { value: Verification; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Unverified' },
]

const EMPTY: Record<Verification, [string, string]> = {
  all: ['No users yet', 'People appear here once they sign up.'],
  verified: ['No verified users yet', 'People appear here once their identity is confirmed.'],
  unverified: ['Nobody is waiting', 'Everyone who signed up is verified.'],
}

const TILES = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4'

function Tiles({ onPick }: { onPick: (verification: Verification) => void }) {
  const query = useOverview()
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading totals" className={TILES}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className={i === 2 ? 'col-span-2 h-[112px] rounded-[1.25rem] sm:col-span-1 sm:h-[132px]' : 'h-[112px] rounded-[1.25rem] sm:h-[132px]'} />
        ))}
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <ErrorState error={query.error} title="We couldn't load the totals" onRetry={() => void query.refetch()} className="py-6" />
      </div>
    )
  }
  return (
    <div className={TILES}>
      <UserTiles overview={query.data} onPick={onPick} lastClassName="col-span-2 sm:col-span-1" />
    </div>
  )
}

/**
 * Manage Users: the totals, then everyone, searchable and filtered by verification. The search, filter and page
 * live in the address, so coming back from a person's page lands where you were.
 */
export default function UsersPage() {
  const [params, setParams] = useSearchParams()
  const [paying, setPaying] = useState<AdminUser | null>(null)
  const asked = params.get('verification')
  const verification: Verification = asked === 'verified' || asked === 'unverified' ? asked : 'all'
  const search = params.get('q') ?? ''
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)
  const query = useAdminUsers({ page, search, verification })

  const update = (changes: Record<string, string>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  const filter = (value: Verification) => update({ verification: value === 'all' ? '' : value, page: '' })
  const toPage = (next: number) => update({ page: next > 1 ? String(next) : '' })

  const [emptyTitle, emptyDescription] = search ? ['No matching users', 'Try a different name or email.'] : EMPTY[verification]

  return (
    <>
      <PageHeader title="Users" crumbs={[{ label: 'Overview', to: '/admin/overview' }, { label: 'Manage Users' }]} />
      <div className="flex flex-col gap-4 sm:gap-6">
        <Tiles onPick={filter} />
        <PagePanel>
          <LedgerTray
            title="All employees"
            tools={
              <>
                <SearchBox label="Search users by name or email" placeholder="Search users" defaultValue={search} onSearch={(value) => update({ q: value, page: '' })} className="sm:w-64" />
                <Segmented value={verification} onValueChange={filter} items={FILTERS} label="Verification" size="sm" fill />
              </>
            }
          >
            <UsersTable
              query={query}
              onPay={setPaying}
              emptyTitle={page > 1 ? 'Nothing on this page' : emptyTitle}
              emptyDescription={page > 1 ? 'The list is shorter than that.' : emptyDescription}
              emptyAction={
                page > 1 && (
                  <Button variant="outline" size="sm" onClick={() => toPage(1)}>
                    Go to the first page
                  </Button>
                )
              }
            />
            {query.data && query.data.items.length > 0 && (
              <div className="px-2 pb-1">
                <Pagination info={query.data.pagination} onPageChange={toPage} noun="users" />
              </div>
            )}
          </LedgerTray>
        </PagePanel>
      </div>
      <PaySalaryModal user={paying} onClose={() => setPaying(null)} />
    </>
  )
}
