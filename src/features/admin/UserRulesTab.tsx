import { useState } from 'react'
import { ArrowRight, Split } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { describeMethod } from '@/features/rules/describe'
import type { SplitRule } from '@/features/rules/types'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useAdminRules } from './api'
import { TableSkeleton, type SkeletonCell } from './TableSkeleton'
import { TableStates } from './TableStates'

type Status = 'all' | 'active' | 'paused'

const STATUSES: { value: Status; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
]

const destinationOf = (rule: SplitRule) => {
  const name = rule.destinationName ?? (rule.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary')
  if (rule.destinationType === 'wallet') return `${name} (wallet)`
  return rule.destinationBank ? `${name} (${rule.destinationBank})` : name
}

const allocated = (rule: SplitRule) => (rule.allocatedThisMonth === null ? '-' : formatKobo(rule.allocatedThisMonth))

const LOADING: SkeletonCell[] = [
  { shape: 'text', className: 'w-1/2 max-w-0 px-4' },
  { shape: 'text', className: 'w-1/2 max-w-0 px-3' },
  { shape: 'text', width: 'w-24', className: 'px-3' },
  { shape: 'text', width: 'w-20', className: 'px-3 max-lg:hidden' },
  { shape: 'pill', width: 'w-14', className: 'px-3' },
  { shape: 'amount', width: 'w-16 lg:w-28', className: 'px-4' },
]

function RulesHead() {
  return (
    <thead>
      <tr className="border-b border-line text-xs text-muted">
        <th scope="col" className="px-4 py-3 font-medium">Rule name</th>
        <th scope="col" className="px-3 py-3 font-medium">Destination</th>
        <th scope="col" className="whitespace-nowrap px-3 py-3 font-medium">Method</th>
        <th scope="col" className="whitespace-nowrap px-3 py-3 font-medium max-lg:hidden">Date created</th>
        <th scope="col" className="whitespace-nowrap px-3 py-3 font-medium">Status</th>
        <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
          <span className="max-lg:hidden">Allocated this month</span>
          <span className="lg:hidden">This month</span>
        </th>
      </tr>
    </thead>
  )
}

export function UserRulesTab({ userId }: { userId: string }) {
  const [status, setStatus] = useState<Status>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useAdminRules(userId, { page, status, search })
  const filtered = status !== 'all' || search !== ''
  return (
    <LedgerTray
      title="All Split Rules"
      tools={
        <>
          <SearchBox
            label="Search split rules"
            placeholder="Search"
            className="sm:w-56"
            onSearch={(value) => {
              setSearch(value)
              setPage(1)
            }}
          />
          <Segmented
            label="Rule status"
            size="sm"
            fill
            className="border border-line"
            value={status}
            onValueChange={(value) => {
              setStatus(value)
              setPage(1)
            }}
            items={STATUSES}
          />
        </>
      }
    >
      <TableStates
        query={query}
        icon={Split}
        skeleton={<TableSkeleton label="Loading split rules" head={<RulesHead />} cells={LOADING} from="md" rows={3} rowClass="py-3" stacked={{ lines: 3, aside: 'pair' }} />}
        emptyTitle={filtered ? 'No matching rules' : 'No split rules yet'}
        emptyDescription={filtered ? 'Try another search or filter.' : 'Nothing is split until this person adds a rule.'}
      >
        {({ items }) => (
          <LedgerSurface>
            <table className="hidden w-full text-left text-sm md:table">
              <caption className="sr-only">Split rules</caption>
              <RulesHead />
              <tbody>
                {items.map((rule) => (
                  <tr key={rule.id} className="border-b border-line last:border-0">
                    <td className="w-1/2 max-w-0 truncate px-4 py-3 font-medium text-ink" title={rule.name}>{rule.name}</td>
                    <td className="w-1/2 max-w-0 truncate px-3 py-3 text-ink-soft" title={destinationOf(rule)}>{destinationOf(rule)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{describeMethod(rule)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-soft max-lg:hidden">{formatDate(rule.createdAt)}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={rule.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink">{allocated(rule)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col divide-y divide-line md:hidden">
              {items.map((rule) => (
                <li key={rule.id} className="flex items-start gap-3 px-3 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{rule.name}</p>
                    <p className="truncate text-xs text-muted">{destinationOf(rule)}</p>
                    <p className="text-xs text-muted">{describeMethod(rule)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="whitespace-nowrap font-semibold tabular-nums text-ink">
                      <span className="sr-only">Allocated this month </span>
                      {allocated(rule)}
                    </span>
                    <StatusBadge status={rule.status} />
                  </div>
                </li>
              ))}
            </ul>
          </LedgerSurface>
        )}
      </TableStates>
      {query.data && query.data.items.length > 0 && (
        <div className="px-2 pb-1">
          <Pagination info={query.data.pagination} onPageChange={setPage} noun="rules" />
        </div>
      )}
      {/* There is no list of split runs for admins; each salary payment carries what its split did. */}
      <div className="px-3 pb-1.5 pt-3 text-[13px] sm:px-4">
        <Link to={`/admin/overview/payments?userId=${encodeURIComponent(userId)}`} className="inline-flex items-center gap-1 font-medium text-action-ink hover:underline">
          Salary payments and their splits <ArrowRight className="size-3.5 shrink-0" aria-hidden />
        </Link>
      </div>
    </LedgerTray>
  )
}
