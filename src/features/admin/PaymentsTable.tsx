import { Banknote, CircleDollarSign, Upload } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import type { Paged } from '@/features/destinations/api'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { PersonCell } from './PersonCell'
import { rowAction, stretchedRow } from './rowButton'
import { TableSkeleton, type SkeletonCell } from './TableSkeleton'
import { TableStates } from './TableStates'
import type { SalaryPayment } from './types'

interface Props {
  query: UseQueryResult<Paged<SalaryPayment>>
  onSelect: (payment: SalaryPayment) => void
  filtered: boolean
  /** The full ledger has room for the date; the overview's half-width table does not */
  dated?: boolean
}

const receiptPath = (reference: string) => `/admin/receipts/${encodeURIComponent(reference)}`

/** The columns while loading: the same ones the table will have, dated or not. */
const loadingCells = (dated?: boolean): SkeletonCell[] => [
  { shape: 'person', mark: true, className: 'px-4' },
  { shape: 'text', className: cn('px-2', dated ? 'max-lg:hidden' : 'max-md:hidden xl:max-[1399px]:hidden') },
  ...(dated ? [{ shape: 'text' as const, className: 'px-2' }] : []),
  { shape: 'pill', className: 'px-2' },
  { shape: 'amount', className: 'px-2' },
  { shape: 'button', className: 'px-2' },
]

function PaymentsHead({ dated }: { dated?: boolean }) {
  return (
    <thead>
      <tr className="border-b border-line text-xs text-muted">
        <th scope="col" className="px-4 py-3 font-medium">Employee</th>
        <th scope="col" className={cn('px-2 py-3 font-medium', dated ? 'w-[18%] max-lg:hidden' : 'w-[132px] max-md:hidden xl:max-[1399px]:hidden')}>Pay ID</th>
        {dated && <th scope="col" className="w-[190px] px-2 py-3 font-medium">Date</th>}
        <th scope="col" className="w-[92px] px-2 py-3 font-medium">Status</th>
        <th scope="col" className="w-[124px] px-2 py-3 text-right font-medium">Amount</th>
        <th scope="col" className="w-14 px-2 py-3">
          <span className="sr-only">Receipt</span>
        </th>
      </tr>
    </thead>
  )
}

/** Salary paid into people's accounts: the overview's short list and the full ledger. */
export function PaymentsTable({ query, onSelect, filtered, dated }: Props) {
  return (
    <TableStates
      query={query}
      icon={Banknote}
      skeleton={<TableSkeleton label="Loading salary payments" head={<PaymentsHead dated={dated} />} cells={loadingCells(dated)} from={dated ? 'md' : 'sm'} fixed rowClass="py-2.5" stacked={{ lines: 2, aside: 'pair' }} />}
      emptyTitle={filtered ? 'No matching payments' : 'No salary payments yet'}
      emptyDescription={filtered ? 'Try a different search, status or date range.' : 'Salaries received into PaySplit accounts appear here.'}
    >
      {({ items }) => (
        <LedgerSurface>
          <table className={cn('hidden w-full table-fixed text-left text-sm', dated ? 'md:table' : 'sm:table')}>
            <caption className="sr-only">Salary payments</caption>
            <PaymentsHead dated={dated} />
            <tbody>
              {items.map((p) => (
                // The whole row opens the details; the name is the button for keyboard and screen readers.
                <tr key={p.reference} onClick={() => onSelect(p)} className="cursor-pointer border-b border-line last:border-0 hover:bg-primary-50/50">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <CircleDollarSign className="size-[18px] shrink-0 text-action-ink max-lg:hidden" aria-hidden />
                      <PersonCell
                        name={
                          <button type="button" aria-label={`View payment to ${p.name}`} className="max-w-full truncate rounded text-left focus-visible:outline-2 focus-visible:outline-solid">
                            {p.name}
                          </button>
                        }
                        email={p.email}
                      />
                    </div>
                  </td>
                  <td title={p.reference} className={cn('truncate px-2 py-2.5 text-ink-soft', dated ? 'max-lg:hidden' : 'max-md:hidden xl:max-[1399px]:hidden')}>{p.reference}</td>
                  {dated && <td className="whitespace-nowrap px-2 py-2.5 text-ink-soft">{formatDateTime(p.createdAt)}</td>}
                  <td className="px-2 py-2.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-semibold tabular-nums text-action-ink">{formatKobo(p.amount)}</td>
                  <td className="px-2 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <Link to={receiptPath(p.reference)} aria-label={`Export receipt for ${p.name}`} className={rowAction}>
                      <Upload className="size-[18px]" aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className={cn('flex flex-col divide-y divide-line', dated ? 'md:hidden' : 'sm:hidden')}>
            {items.map((p) => (
              <li key={p.reference} className="relative flex items-center gap-3 px-3 py-3 text-sm active:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onSelect(p)} aria-label={`View payment to ${p.name}`} className={stretchedRow}>
                    {p.name}
                  </button>
                  <p className="truncate text-xs text-muted">{[formatDate(p.createdAt), p.reference].join(' · ')}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="whitespace-nowrap font-semibold tabular-nums text-action-ink">{formatKobo(p.amount)}</span>
                  <StatusBadge status={p.status} />
                </div>
              </li>
            ))}
          </ul>
        </LedgerSurface>
      )}
    </TableStates>
  )
}
