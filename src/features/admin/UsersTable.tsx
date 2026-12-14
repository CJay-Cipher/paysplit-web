import { Eye, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { Paged } from '@/features/destinations/api'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDate, ordinal } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { PersonCell } from './PersonCell'
import { rowAction, stretchedRow } from './rowButton'
import { TableSkeleton, type SkeletonCell } from './TableSkeleton'
import { TableStates } from './TableStates'
import type { AdminUser } from './types'

interface Props {
  query: UseQueryResult<Paged<AdminUser>>
  onPay: (user: AdminUser) => void
  emptyTitle: string
  emptyDescription: string
  emptyAction?: ReactNode
}

const Verification = ({ verified }: { verified: boolean }) => <Badge tone={verified ? 'success' : 'warning'}>{verified ? 'Verified' : 'Unverified'}</Badge>

const money = (kobo: number | null) => (kobo === null ? '-' : formatKobo(kobo))

/** Paid this month, ready for a salary review, or why not. Nobody who is not eligible can be picked. */
function PayState({ user, onPay }: { user: AdminUser; onPay: (user: AdminUser) => void }) {
  if (user.payIn.paidThisMonth) return <span className="text-[13px] font-medium text-success-ink">Paid</span>
  if (!user.payIn.eligible) return <span className="text-[13px] font-medium text-muted">Not eligible</span>
  return (
    <Button size="sm" className="relative z-10 whitespace-nowrap" onClick={() => onPay(user)} aria-label={`Review salary for ${user.name}`}>
      Review salary
    </Button>
  )
}

const HEAD = 'whitespace-nowrap px-2 py-3 font-medium'
const CELL = 'whitespace-nowrap px-2 py-3'

/** The columns while loading: the same padding and hide rules as the rows below. */
const LOADING: SkeletonCell[] = [
  { shape: 'person', className: 'w-full max-w-0 px-4' },
  { shape: 'text', width: 'w-12', className: 'px-2 max-[1399px]:hidden' },
  { shape: 'text', width: 'w-20', className: 'px-2 max-xl:hidden' },
  { shape: 'pill', className: 'px-2' },
  { shape: 'text', width: 'w-24', className: 'px-2 max-lg:hidden' },
  { shape: 'amount', width: 'w-20', className: 'px-2 max-xl:hidden' },
  { shape: 'text', width: 'w-8', className: 'px-2 max-[1399px]:hidden' },
  { shape: 'amount', className: 'px-2' },
  { shape: 'actions', className: 'px-2' },
]

function UsersHead() {
  return (
    <thead>
      <tr className="border-b border-line text-xs text-muted">
        <th scope="col" className="px-4 py-3 font-medium">Employee</th>
        <th scope="col" className={`${HEAD} max-[1399px]:hidden`}>Country</th>
        <th scope="col" className={`${HEAD} max-xl:hidden`}>Date joined</th>
        <th scope="col" className={HEAD}>KYC verification</th>
        <th scope="col" className={`${HEAD} max-lg:hidden`}>Salary account</th>
        <th scope="col" className={`${HEAD} text-right max-xl:hidden`}>Total paid</th>
        <th scope="col" className={`${HEAD} max-[1399px]:hidden`}>Pay day</th>
        <th scope="col" className={`${HEAD} text-right`}>Salary amount</th>
        <th scope="col" className="px-2 py-3 text-right font-medium">Action</th>
      </tr>
    </thead>
  )
}

/** Everyone on the platform. Columns drop out as the screen narrows; phones get one card per person. */
export function UsersTable({ query, onPay, emptyTitle, emptyDescription, emptyAction }: Props) {
  return (
    <TableStates query={query} icon={Users} skeleton={<TableSkeleton label="Loading users" head={<UsersHead />} cells={LOADING} from="md" rows={6} rowClass="py-3" stacked={{ lines: 2, aside: 'pill', action: true }} />} emptyTitle={emptyTitle} emptyDescription={emptyDescription} emptyAction={emptyAction}>
      {({ items }) => (
        <LedgerSurface>
          <table className="hidden w-full text-left text-sm md:table">
            <caption className="sr-only">Users</caption>
            <UsersHead />
            <tbody>
              {items.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0 hover:bg-primary-50/50">
                  {/* The one column that gives way, so the figures never wrap. */}
                  <td className="w-full max-w-0 px-4 py-3">
                    <PersonCell name={u.name} email={u.email} />
                  </td>
                  <td className={`${CELL} text-ink-soft max-[1399px]:hidden`}>{u.country ?? '-'}</td>
                  <td className={`${CELL} text-ink-soft max-xl:hidden`}>{formatDate(u.joinedAt)}</td>
                  <td className={CELL}>
                    <Verification verified={u.verified} />
                    {u.kycMethod && <p className="mt-1 text-xs text-muted">{u.kycMethod}</p>}
                  </td>
                  <td className={`${CELL} max-lg:hidden`}>
                    {u.salaryAccount ? (
                      <>
                        <p title={u.salaryAccount.bankName ?? undefined} className="max-w-[170px] truncate text-ink">{u.salaryAccount.bankName ?? 'PaySplit account'}</p>
                        <p className="text-xs text-muted">{[u.salaryAccount.number, u.salaryAccount.currency].filter(Boolean).join(' ')}</p>
                      </>
                    ) : (
                      <span className="text-muted">Not set up</span>
                    )}
                  </td>
                  <td className={`${CELL} text-right font-medium tabular-nums text-ink max-xl:hidden`}>{money(u.salaryPaid)}</td>
                  <td className={`${CELL} text-ink-soft max-[1399px]:hidden`}>{u.payDay === null ? '-' : ordinal(u.payDay)}</td>
                  <td className={`${CELL} text-right font-medium tabular-nums text-ink`}>{money(u.salaryAmount)}</td>
                  <td className="px-2 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <div className="flex flex-col items-end">
                        <PayState user={u} onPay={onPay} />
                        {!u.payIn.eligible && !u.payIn.paidThisMonth && u.payIn.reason && (
                          <span className="max-w-[150px] text-right text-xs leading-4 text-muted">{u.payIn.reason}</span>
                        )}
                      </div>
                      <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className={rowAction}>
                        <Eye className="size-[18px]" aria-hidden />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col divide-y divide-line md:hidden">
            {items.map((u) => (
              <li key={u.id} className="relative flex flex-col gap-2 px-3 py-3 text-sm active:bg-gray-50">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className={stretchedRow}>
                      {u.name}
                    </Link>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                  </div>
                  <Verification verified={u.verified} />
                </div>
                <div className="flex min-h-9 items-center justify-between gap-3">
                  <p className="min-w-0 text-xs text-muted">
                    {u.salaryAmount === null ? (
                      (u.country ?? '')
                    ) : (
                      <>
                        Salary <span className="whitespace-nowrap font-semibold tabular-nums text-ink">{formatKobo(u.salaryAmount)}</span>
                        {u.payDay !== null && <span className="whitespace-nowrap max-[359px]:hidden"> · {ordinal(u.payDay)}</span>}
                      </>
                    )}
                    {!u.payIn.eligible && !u.payIn.paidThisMonth && u.payIn.reason && <span className="block">{u.payIn.reason}</span>}
                  </p>
                  <span className="shrink-0">
                    <PayState user={u} onPay={onPay} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </LedgerSurface>
      )}
    </TableStates>
  )
}
