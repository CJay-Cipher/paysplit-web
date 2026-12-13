import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Landmark, Pencil, Plus, Trash2, Wallet as WalletIcon, Workflow } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState, ListSkeleton, Refreshing } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Switch } from '@/components/ui/Switch'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useDeleteRule, useRules, useSetRuleStatus } from './api'
import { describeMethod } from './describe'
import { ruleErrorMessage } from './errors'
import type { SplitRule } from './types'

type Status = 'all' | 'active' | 'paused'

interface RulesTableProps {
  onAdd: () => void
  onEdit: (rule: SplitRule) => void
}

export function RulesTable({ onAdd, onEdit }: RulesTableProps) {
  const toast = useToast()
  const [status, setStatus] = useState<Status>('all')
  const [params] = useSearchParams()
  const linked = params.get('search')
  const [search, setSearch] = useState(linked ?? '')
  const [seenLink, setSeenLink] = useState(linked)
  const [page, setPage] = useState(1)
  const list = useRules({ page, status, search })
  const setRuleStatus = useSetRuleStatus()
  const remove = useDeleteRule()
  const [deleting, setDeleting] = useState<SplitRule | null>(null)

  // The header search can send a rule's name here while this page is already open.
  if (linked !== seenLink) {
    setSeenLink(linked)
    if (linked !== null) {
      setSearch(linked)
      setPage(1)
    }
  }

  const toggle = (rule: SplitRule, on: boolean) =>
    setRuleStatus.mutate(
      { id: rule.id, status: on ? 'active' : 'paused' },
      {
        onSuccess: () => toast.success(on ? `${rule.name} activated.` : `${rule.name} paused.`),
        onError: (e) => toast.error(ruleErrorMessage(e)),
      },
    )

  const destination = (r: SplitRule) => (
    <span className="inline-flex items-center gap-2">
      {r.destinationType === 'wallet' ? <WalletIcon className="size-4 shrink-0 text-action-ink" aria-hidden /> : <Landmark className="size-4 shrink-0 text-action-ink" aria-hidden />}
      <span className="truncate">{r.destinationName ?? (r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary')}</span>
    </span>
  )

  const actions = (r: SplitRule) => (
    <div className="flex items-center justify-end gap-1">
      <button type="button" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50">
        <Pencil className="size-4" aria-hidden />
      </button>
      <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setDeleting(r)} className="grid size-9 place-items-center rounded-full text-danger-ink hover:bg-danger-tint">
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )

  const statusControl = (r: SplitRule) => (
    <div className="flex items-center gap-2.5">
      <Switch checked={r.status === 'active'} onCheckedChange={(on) => toggle(r, on)} label={`${r.name} is ${r.status}`} disabled={setRuleStatus.isPending} />
      <span className={cn('text-[13px]', r.status === 'active' ? 'text-success-ink' : 'text-warning-ink')}>{r.status === 'active' ? 'Active' : 'Paused'}</span>
    </div>
  )

  return (
    <Card className="p-3 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-[15px] font-semibold sm:text-lg">All Salary Rules</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented
            label="Filter rules by status"
            size="sm"
            fill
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
            key={seenLink ?? ''}
            defaultValue={search}
            label="Search rules"
            placeholder="Search rules"
            className="sm:w-64"
            onSearch={(v) => {
              setSearch(v)
              setPage(1)
            }}
          />
        </div>
      </div>

      {list.isPending ? (
        <ListSkeleton label="Loading rules" />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={Workflow}
          title={search || status !== 'all' ? 'No matching rules' : 'No split rules yet'}
          description={search || status !== 'all' ? 'Try another search or filter.' : 'A rule tells Paysplit how much of each salary goes to a wallet or a person, automatically.'}
          action={
            !search && status === 'all' ? (
              <Button onClick={onAdd}>
                <Plus className="size-4" aria-hidden /> Add New Rule
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Refreshing busy={list.isPlaceholderData}>
          <table className="hidden w-full text-left text-sm lg:table">
            <caption className="sr-only">Split rules in priority order</caption>
            <thead>
              <tr className="border-b border-line text-[13px] text-muted">
                <th scope="col" className="px-3 py-3 font-medium">Rule</th>
                <th scope="col" className="px-3 py-3 font-medium">Destination</th>
                <th scope="col" className="px-3 py-3 font-medium">Method</th>
                <th scope="col" className="px-3 py-3 font-medium">Created</th>
                <th scope="col" className="px-3 py-3 font-medium">This month</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((r) => (
                <tr key={r.id} className="border-b border-line/70 last:border-0">
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <Badge tone="info" className="shrink-0">
                        <span className="sr-only">Priority </span>#{r.priority}
                      </Badge>
                      <span className="font-medium text-ink">{r.name}</span>
                    </div>
                  </td>
                  <td className="max-w-[220px] px-3 py-3.5 text-ink-soft">{destination(r)}</td>
                  <td className="px-3 py-3.5 text-ink-soft">{describeMethod(r)}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-ink-soft">{formatDate(r.createdAt)}</td>
                  <td className="px-3 py-3.5 tabular-nums text-ink-soft">{r.allocatedThisMonth === null ? '—' : formatKobo(r.allocatedThisMonth)}</td>
                  <td className="px-3 py-3.5">{statusControl(r)}</td>
                  <td className="px-3 py-2.5">{actions(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col divide-y divide-line lg:hidden">
            {list.data.items.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium text-ink">
                      <Badge tone="info">
                        <span className="sr-only">Priority </span>#{r.priority}
                      </Badge>
                      <span className="truncate">{r.name}</span>
                    </p>
                    <p className="mt-1.5 text-[13px] text-ink-soft">{destination(r)}</p>
                  </div>
                  <p className="shrink-0 text-right text-sm font-semibold">{describeMethod(r)}</p>
                </div>
                <div className="flex items-center justify-between">
                  {statusControl(r)}
                  {actions(r)}
                </div>
              </li>
            ))}
          </ul>
          <Pagination info={list.data.pagination} onPageChange={setPage} noun="rules" />
        </Refreshing>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this rule?"
        description={`${deleting?.name ?? 'This rule'} will stop splitting your salary. Money already moved is not affected.`}
        confirmLabel="Delete rule"
        onConfirm={async () => {
          if (!deleting) return
          await remove.mutateAsync(deleting.id)
          toast.success('Rule deleted.')
        }}
      />
    </Card>
  )
}
