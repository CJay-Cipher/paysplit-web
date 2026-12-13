import { useState } from 'react'
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState, Refreshing, Skeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDate, initials } from '@/lib/format'
import { useBeneficiaries, useDeleteBeneficiary } from './api'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { LedgerTray } from '@/components/ui/LedgerTray'
import type { Beneficiary } from './types'

type Status = 'all' | 'active' | 'paused'

const ACTION = 'grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50'

function Avatar({ name }: { name: string }) {
  const [first, ...rest] = name.split(' ')
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-100 text-xs font-semibold text-primary-800">
      {initials(first, rest[rest.length - 1])}
    </span>
  )
}

/** Active is the normal state, so only a paused recipient is marked. */
const Paused = ({ who }: { who: Beneficiary }) => (who.status === 'paused' ? <StatusBadge status="paused" /> : null)

function Category({ name }: { name: string | null }) {
  if (!name) return <span className="text-muted">—</span>
  return <span className="inline-block max-w-[140px] truncate rounded-lg border border-line bg-panel px-2.5 py-1 align-middle text-xs text-ink-soft">{name}</span>
}

function Rows() {
  return (
    <LedgerSurface>
      <div role="status" aria-label="Loading beneficiaries" className="divide-y divide-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-3.5 sm:px-4">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-40 max-w-full" />
              <Skeleton className="h-3 w-28 md:hidden" />
            </div>
            <Skeleton className="hidden h-3.5 w-28 md:block" />
            <Skeleton className="hidden h-6 w-20 lg:block" />
            <Skeleton className="h-6 w-24" />
          </div>
        ))}
      </div>
    </LedgerSurface>
  )
}

export function BeneficiariesTab({ onAdd }: { onAdd: () => void }) {
  const toast = useToast()
  const [status, setStatus] = useState<Status>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const list = useBeneficiaries({ page, status, search })
  const remove = useDeleteBeneficiary()
  const [editing, setEditing] = useState<Beneficiary | null>(null)
  const [deleting, setDeleting] = useState<Beneficiary | null>(null)
  const filtered = search !== '' || status !== 'all'

  const actions = (b: Beneficiary) => (
    <div className="flex items-center justify-end">
      <Link to={`/destinations/beneficiaries/${b.id}`} aria-label={`View recipient, ${b.name}`} className={ACTION}>
        <Eye className="size-4" aria-hidden />
      </Link>
      <button type="button" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)} className={ACTION}>
        <Pencil className="size-4" aria-hidden />
      </button>
      <button type="button" aria-label={`Delete ${b.name}`} onClick={() => setDeleting(b)} className="grid size-9 place-items-center rounded-full text-danger-ink hover:bg-danger-tint">
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )

  return (
    <LedgerTray
      title="All Beneficiaries"
      tools={
        <>
          <SearchBox
            label="Search beneficiaries"
            placeholder="Search"
            className="sm:w-56"
            onSearch={(v) => {
              setSearch(v)
              setPage(1)
            }}
          />
          <Segmented
            label="Filter by status"
            fill
            className="border border-line"
            value={status}
            onValueChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            items={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'paused', label: 'Paused' },
            ]}
          />
        </>
      }
    >
      {list.isPending ? (
        <Rows />
      ) : list.isError ? (
        <LedgerSurface>
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </LedgerSurface>
      ) : list.data.items.length === 0 ? (
        <LedgerSurface>
          <EmptyState
            icon={Users}
            title={filtered ? 'No matching recipients' : 'No beneficiary yet'}
            description={filtered ? 'Try another search or filter.' : 'Add the people or accounts that should receive a share of your salary.'}
            action={
              filtered ? undefined : (
                <Button onClick={onAdd}>
                  <Plus className="size-4" aria-hidden /> Add beneficiary
                </Button>
              )
            }
          />
        </LedgerSurface>
      ) : (
        <Refreshing busy={list.isPlaceholderData}>
          <LedgerSurface>
            {/* Tablet and desktop: table. Category and next split join at desktop width. */}
            <table className="hidden w-full text-left text-sm md:table">
              <caption className="sr-only">Beneficiaries</caption>
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">Recipient</th>
                  <th scope="col" className="px-3 py-3 font-medium">Bank</th>
                  <th scope="col" className="px-3 py-3 font-medium">Account</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Category</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Next split</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((b) => (
                  <tr key={b.id} className="border-b border-line last:border-0 hover:bg-primary-50/50">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        <Avatar name={b.name} />
                        <span className="font-medium text-ink">{b.name}</span>
                        <Paused who={b} />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-ink-soft">{b.bankName ?? '—'}</td>
                    <td className="px-3 py-2 tabular-nums text-ink-soft">{b.accountNumber ?? '—'}</td>
                    <td className="hidden px-3 py-2 lg:table-cell">
                      <Category name={b.categoryName} />
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-2 font-medium text-ink lg:table-cell">{b.nextSplit ? formatDate(b.nextSplit) : '—'}</td>
                    <td className="px-3 py-2">{actions(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col divide-y divide-line md:hidden">
              {list.data.items.map((b) => (
                <li key={b.id} className="px-3 pb-1.5 pt-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={b.name} />
                    <div className="min-w-0 flex-1 text-xs text-muted">
                      <p className="truncate text-sm font-medium text-ink">{b.name}</p>
                      <p className="truncate">
                        {b.bankName ?? '—'} · {b.accountNumber ?? '—'}
                      </p>
                      <p>{[b.categoryName, b.nextSplit ? `Next split ${formatDate(b.nextSplit)}` : null].filter(Boolean).join(' · ')}</p>
                    </div>
                    <Paused who={b} />
                  </div>
                  {actions(b)}
                </li>
              ))}
            </ul>
          </LedgerSurface>
          <div className="px-2 pb-1">
            <Pagination info={list.data.pagination} onPageChange={setPage} noun="recipients" />
          </div>
        </Refreshing>
      )}

      {editing && <BeneficiaryFormModal open onOpenChange={(o) => !o && setEditing(null)} beneficiary={editing} />}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this recipient?"
        description={`${deleting?.name ?? 'This recipient'} will be removed. Any split rule that sends money to them will stop working.`}
        confirmLabel="Delete recipient"
        onConfirm={async () => {
          if (!deleting) return
          await remove.mutateAsync(deleting.id)
          toast.success('Recipient deleted.')
        }}
      />
    </LedgerTray>
  )
}
