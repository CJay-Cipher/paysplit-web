import { useState } from 'react'
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { formatDate, initials } from '@/lib/format'
import { useBeneficiaries, useDeleteBeneficiary } from './api'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import type { Beneficiary } from './types'

type Status = 'all' | 'active' | 'paused'

function Avatar({ name }: { name: string }) {
  const [first, ...rest] = name.split(' ')
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-100 text-[13px] font-semibold text-primary-800">
      {initials(first, rest[rest.length - 1])}
    </span>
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

  const actions = (b: Beneficiary) => (
    <div className="flex items-center justify-end gap-1">
      <Link to={`/destinations/beneficiaries/${b.id}`} aria-label={`View recipient, ${b.name}`} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50">
        <Eye className="size-4" aria-hidden />
      </Link>
      <button type="button" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50">
        <Pencil className="size-4" aria-hidden />
      </button>
      <button type="button" aria-label={`Delete ${b.name}`} onClick={() => setDeleting(b)} className="grid size-9 place-items-center rounded-full text-danger-ink hover:bg-danger-tint">
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )

  return (
    <Card className="p-3 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-lg font-semibold">All Beneficiaries</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented
            label="Filter by status"
            size="sm"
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
          <SearchBox
            label="Search beneficiaries"
            placeholder="Search recipients"
            className="sm:w-64"
            onSearch={(v) => {
              setSearch(v)
              setPage(1)
            }}
          />
        </div>
      </div>

      {list.isPending ? (
        <ListSkeleton label="Loading beneficiaries" />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search || status !== 'all' ? 'No matching recipients' : 'No beneficiary yet'}
          description={search || status !== 'all' ? 'Try another search or filter.' : 'Add the people or accounts that should receive a share of your salary.'}
          action={
            !search && status === 'all' ? (
              <Button onClick={onAdd}>
                <Plus className="size-4" aria-hidden /> Add beneficiary
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')} aria-busy={list.isPlaceholderData}>
          <table className="hidden w-full text-left text-sm lg:table">
            <caption className="sr-only">Beneficiaries</caption>
            <thead>
              <tr className="border-b border-line text-[13px] text-muted">
                <th scope="col" className="px-3 py-3 font-medium">Recipient</th>
                <th scope="col" className="px-3 py-3 font-medium">Bank</th>
                <th scope="col" className="px-3 py-3 font-medium">Account</th>
                <th scope="col" className="px-3 py-3 font-medium">Category</th>
                <th scope="col" className="px-3 py-3 font-medium">Next split</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((b) => (
                <tr key={b.id} className="border-b border-line/70 last:border-0">
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={b.name} />
                      <span className="font-medium text-ink">{b.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">{b.bankName ?? '—'}</td>
                  <td className="px-3 py-3.5 tabular-nums text-ink-soft">{b.accountNumber ?? '—'}</td>
                  <td className="px-3 py-3.5 text-ink-soft">{b.categoryName ?? '—'}</td>
                  <td className="px-3 py-3.5 text-ink-soft">{b.nextSplit ? formatDate(b.nextSplit) : '—'}</td>
                  <td className="px-3 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-3 py-2.5">{actions(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col divide-y divide-line lg:hidden">
            {list.data.items.map((b) => (
              <li key={b.id} className="flex flex-col gap-3 py-4">
                <div className="flex items-start gap-3">
                  <Avatar name={b.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{b.name}</p>
                    <p className="truncate text-[13px] text-muted">
                      {b.bankName ?? '—'} · {b.accountNumber ?? '—'}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="flex items-center justify-between text-[13px] text-muted">
                  <span>{[b.categoryName, b.nextSplit ? `Next split ${formatDate(b.nextSplit)}` : null].filter(Boolean).join(' · ')}</span>
                  {actions(b)}
                </div>
              </li>
            ))}
          </ul>
          <Pagination info={list.data.pagination} onPageChange={setPage} noun="recipients" />
        </div>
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
    </Card>
  )
}
