import { useState, type ReactNode } from 'react'
import { Eye, Users } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Modal } from '@/components/ui/Modal'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import type { Beneficiary } from '@/features/destinations/types'
import type { SplitRule } from '@/features/rules/types'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useAdminBeneficiaries, useEveryRule } from './api'
import { findRule } from './findRule'
import { LinkedRuleLine } from './LinkedRuleLine'
import { maskAccount } from './normalize'
import { rowAction, stretchedRow } from './rowButton'
import { TableSkeleton, type SkeletonCell } from './TableSkeleton'
import { TableStates } from './TableStates'

type Status = 'all' | 'active' | 'paused'

const STATUSES: { value: Status; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
]

const Category = ({ name }: { name: string | null }) =>
  name ? <span className="inline-block max-w-[140px] truncate rounded-lg border border-line bg-panel px-2.5 py-1 align-middle text-xs text-ink-soft">{name}</span> : <span className="text-muted">-</span>

function Details({ recipient, rule }: { recipient: Beneficiary; rule: SplitRule | undefined }) {
  const facts: [string, ReactNode][] = [
    ['Bank', recipient.bankName],
    ['Account number', maskAccount(recipient.accountNumber)],
    ['Category', recipient.categoryName],
    ['Narration', recipient.narration],
    ['Status', <StatusBadge key="status" status={recipient.status} />],
    ['Sent so far', recipient.totalAllocated === null ? null : formatKobo(recipient.totalAllocated)],
    ['Next split', recipient.nextSplit ? formatDate(recipient.nextSplit) : null],
    ['Added', recipient.createdAt ? formatDate(recipient.createdAt) : null],
  ]
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-panel p-2">
      <dl className="rounded-xl border border-line bg-surface px-4 py-1.5 text-sm">
        {facts.map(
          ([label, value]) =>
            value && (
              <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-ink">{value}</dd>
              </div>
            ),
        )}
      </dl>
      <section className="rounded-xl border border-line bg-surface px-4 py-3">
        <h3 className="mb-1.5 text-sm font-semibold text-ink">Linked split rule</h3>
        {rule && <p className="text-[13px] text-ink">{rule.name}</p>}
        <LinkedRuleLine rule={rule} />
      </section>
    </div>
  )
}

const LOADING: SkeletonCell[] = [
  { shape: 'text', className: 'w-full max-w-0 px-4' },
  { shape: 'text', width: 'w-20', className: 'px-3' },
  { shape: 'text', width: 'w-20', className: 'px-3' },
  { shape: 'pill', width: 'w-16', className: 'px-3 max-lg:hidden' },
  { shape: 'text', width: 'w-20', className: 'px-3 max-lg:hidden' },
  { shape: 'button', className: 'px-3' },
]

function RecipientsHead() {
  return (
    <thead>
      <tr className="border-b border-line text-xs text-muted">
        <th scope="col" className="px-4 py-3 font-medium">Recipient</th>
        <th scope="col" className="px-3 py-3 font-medium">Bank</th>
        <th scope="col" className="whitespace-nowrap px-3 py-3 font-medium">Account</th>
        <th scope="col" className="px-3 py-3 font-medium max-lg:hidden">Category</th>
        <th scope="col" className="whitespace-nowrap px-3 py-3 font-medium max-lg:hidden">Next split</th>
        <th scope="col" className="px-3 py-3 text-right font-medium">Action</th>
      </tr>
    </thead>
  )
}

export function UserBeneficiariesTab({ userId }: { userId: string }) {
  const [status, setStatus] = useState<Status>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<Beneficiary | null>(null)
  const query = useAdminBeneficiaries(userId, { page, status, search })
  const rules = useEveryRule(userId)
  const filtered = status !== 'all' || search !== ''
  return (
    <LedgerTray
      title="All Beneficiaries"
      tools={
        <>
          <SearchBox
            label="Search beneficiaries"
            placeholder="Search"
            className="sm:w-56"
            onSearch={(value) => {
              setSearch(value)
              setPage(1)
            }}
          />
          <Segmented
            label="Recipient status"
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
        icon={Users}
        skeleton={<TableSkeleton label="Loading beneficiaries" head={<RecipientsHead />} cells={LOADING} from="md" rows={3} rowClass="py-1.5" stacked={{ lines: 3 }} />}
        emptyTitle={filtered ? 'No matching recipients' : 'No beneficiaries yet'}
        emptyDescription={filtered ? 'Try another search or filter.' : 'People this user sends money to appear here.'}
      >
        {({ items }) => (
          <LedgerSurface>
            <table className="hidden w-full text-left text-sm md:table">
              <caption className="sr-only">Beneficiaries</caption>
              <RecipientsHead />
              <tbody>
                {items.map((b) => (
                  <tr key={b.id} className="border-b border-line last:border-0 hover:bg-primary-50/50">
                    <td className="w-full max-w-0 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-ink">{b.name}</span>
                        {b.status === 'paused' && <StatusBadge status="paused" />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">{b.bankName ?? '-'}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink-soft">{maskAccount(b.accountNumber) ?? '-'}</td>
                    <td className="px-3 py-2.5 max-lg:hidden">
                      <Category name={b.categoryName} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-ink max-lg:hidden">{b.nextSplit ? formatDate(b.nextSplit) : '-'}</td>
                    <td className="px-3 py-1.5">
                      <button type="button" aria-label={`View recipient, ${b.name}`} onClick={() => setOpen(b)} className={`${rowAction} ml-auto`}>
                        <Eye className="size-[18px]" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col divide-y divide-line md:hidden">
              {items.map((b) => (
                <li key={b.id} className="relative flex items-center gap-3 px-3 py-3 text-sm active:bg-gray-50">
                  <div className="min-w-0 flex-1">
                    <button type="button" aria-label={`View recipient, ${b.name}`} onClick={() => setOpen(b)} className={stretchedRow}>
                      {b.name}
                    </button>
                    <p className="truncate text-xs text-muted">{[b.bankName, maskAccount(b.accountNumber)].filter(Boolean).join(' · ')}</p>
                    {b.categoryName && <p className="truncate text-xs text-muted">{b.categoryName}</p>}
                  </div>
                  {b.status === 'paused' && <StatusBadge status="paused" />}
                </li>
              ))}
            </ul>
          </LedgerSurface>
        )}
      </TableStates>
      {query.data && query.data.items.length > 0 && (
        <div className="px-2 pb-1">
          <Pagination info={query.data.pagination} onPageChange={setPage} noun="recipients" />
        </div>
      )}
      <Modal open={open !== null} onOpenChange={(next) => !next && setOpen(null)} size="md" placement="top-right" align="left" title={open?.name ?? 'Recipient'} focusableBody>
        {open && <Details recipient={open} rule={findRule(rules.data, 'beneficiary', open)} />}
      </Modal>
    </LedgerTray>
  )
}
