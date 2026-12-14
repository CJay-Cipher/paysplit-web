import { Eye, Users } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import type { Paged } from '@/features/destinations/api'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDate } from '@/lib/format'
import { PersonCell } from './PersonCell'
import { rowAction, stretchedRow } from './rowButton'
import { TableSkeleton, type SkeletonCell } from './TableSkeleton'
import { TableStates } from './TableStates'
import type { AdminUser } from './types'

const Verification = ({ verified }: { verified: boolean }) => <Badge tone={verified ? 'success' : 'warning'}>{verified ? 'Verified' : 'Unverified'}</Badge>

/** The columns while loading. The Status column is only known once the accounts arrive. */
const LOADING: SkeletonCell[] = [
  { shape: 'person', className: 'px-4' },
  { shape: 'text', className: 'px-2' },
  { shape: 'pill', className: 'px-2' },
  { shape: 'button', className: 'px-2' },
]

function RecentHead({ withStatus }: { withStatus: boolean }) {
  return (
    <thead>
      <tr className="border-b border-line text-xs text-muted">
        <th scope="col" className="px-4 py-3 font-medium">Employee</th>
        <th scope="col" className="w-[112px] px-2 py-3 font-medium">Joined</th>
        <th scope="col" className="w-[104px] px-2 py-3 font-medium">Verification</th>
        {withStatus && <th scope="col" className="w-[92px] px-2 py-3 font-medium max-md:hidden">Status</th>}
        <th scope="col" className="w-14 px-2 py-3">
          <span className="sr-only">Action</span>
        </th>
      </tr>
    </thead>
  )
}

/** The newest people on the platform, on the overview. */
export function RecentUsersTable({ query, searching }: { query: UseQueryResult<Paged<AdminUser>>; searching: boolean }) {
  return (
    <TableStates
      query={query}
      icon={Users}
      skeleton={<TableSkeleton label="Loading users" head={<RecentHead withStatus={false} />} cells={LOADING} from="sm" fixed rowClass="py-2.5" stacked={{ lines: 2, aside: 'pair' }} />}
      emptyTitle={searching ? 'No matching users' : 'No users yet'}
      emptyDescription={searching ? 'Try a different name or email.' : 'People appear here once they sign up.'}
    >
      {({ items }) => {
        // Only shown when the API says what state an account is in.
        const withStatus = items.some((u) => u.status)
        return (
          <LedgerSurface>
            <table className="hidden w-full table-fixed text-left text-sm sm:table">
              <caption className="sr-only">Recent users</caption>
              <RecentHead withStatus={withStatus} />
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="border-b border-line last:border-0 hover:bg-primary-50/50">
                    <td className="px-4 py-2.5">
                      <PersonCell name={u.name} email={u.email} />
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-ink-soft">{formatDate(u.joinedAt)}</td>
                    <td className="px-2 py-2.5">
                      <Verification verified={u.verified} />
                    </td>
                    {withStatus && <td className="px-2 py-2.5 max-md:hidden">{u.status && <StatusBadge status={u.status} />}</td>}
                    <td className="px-2 py-2.5">
                      <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className={rowAction}>
                        <Eye className="size-[18px]" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col divide-y divide-line sm:hidden">
              {items.map((u) => (
                <li key={u.id} className="relative flex items-center gap-3 px-3 py-3 text-sm active:bg-gray-50">
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className={stretchedRow}>
                      {u.name}
                    </Link>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Verification verified={u.verified} />
                    <span className="text-xs text-muted">{formatDate(u.joinedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </LedgerSurface>
        )
      }}
    </TableStates>
  )
}
