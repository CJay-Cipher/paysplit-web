import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Lock, Pause, Pencil, Play, Plus, Trash2, Workflow } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState, Refreshing, Skeleton } from '@/components/ui/Feedback'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useDeleteRule, useRules, useSetRuleStatus } from './api'
import { ruleErrorMessage } from './errors'
import type { SplitRule } from './types'

type Status = 'all' | 'active' | 'paused'

interface RulesTableProps {
  onAdd: () => void
  onEdit: (rule: SplitRule) => void
}

const ACTION = 'grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50 disabled:opacity-50'

/** "Rent (wallet)", or "Funke Adebayo (GTBank)" when the rule says which bank. */
function destinationText(r: SplitRule) {
  const name = r.destinationName ?? (r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary')
  const note = r.destinationType === 'wallet' ? 'wallet' : (r.destinationBank ?? 'beneficiary')
  return `${name} (${note})`
}

const methodText = (r: SplitRule) => (r.method === 'percentage' ? `${r.value}%` : formatKobo(r.value))
const thisMonth = (r: SplitRule) => (r.allocatedThisMonth === null ? '—' : formatKobo(r.allocatedThisMonth))

function Priority({ rule }: { rule: SplitRule }) {
  return (
    <span className="grid h-5 min-w-7 shrink-0 place-items-center rounded-md bg-primary-50 px-1.5 text-[11px] font-semibold text-primary-800">
      <span className="sr-only">Priority </span>#{rule.priority}
    </span>
  )
}

function Rows() {
  return (
    <LedgerSurface>
      <div role="status" aria-label="Loading rules" className="divide-y divide-line">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-3.5 sm:px-4">
            <Skeleton className="h-5 w-7" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-44 max-w-full" />
              <Skeleton className="h-3 w-28 md:hidden" />
            </div>
            <Skeleton className="hidden h-3.5 w-32 md:block" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="hidden h-8 w-24 md:block" />
          </div>
        ))}
      </div>
    </LedgerSurface>
  )
}

export function RulesTable({ onAdd, onEdit }: RulesTableProps) {
  const toast = useToast()
  const locked = useIdentityLocked()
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
  const filtered = search !== '' || status !== 'all'

  // The header search can send a rule's name here while this page is already open.
  if (linked !== seenLink) {
    setSeenLink(linked)
    if (linked !== null) {
      setSearch(linked)
      setPage(1)
    }
  }

  const toggle = (rule: SplitRule) => {
    const on = rule.status !== 'active'
    if (on && locked) return toast.error('Verify your identity to activate this rule.')
    setRuleStatus.mutate(
      { id: rule.id, status: on ? 'active' : 'paused' },
      {
        onSuccess: () => toast.success(on ? `${rule.name} activated.` : `${rule.name} paused.`),
        onError: (e) => toast.error(ruleErrorMessage(e)),
      },
    )
  }

  const actions = (r: SplitRule) => {
    const running = r.status === 'active'
    const held = locked && !running
    const Icon = running ? Pause : held ? Lock : Play
    return (
      <div className="flex items-center justify-end">
        <button type="button" aria-label={`${running ? 'Pause' : 'Activate'} ${r.name}${held ? ' (verify your identity first)' : ''}`} onClick={() => toggle(r)} disabled={setRuleStatus.isPending} className={ACTION}>
          <Icon className="size-4" aria-hidden />
        </button>
        <button type="button" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)} className={ACTION}>
          <Pencil className="size-4" aria-hidden />
        </button>
        <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setDeleting(r)} className="grid size-9 place-items-center rounded-full text-danger-ink hover:bg-danger-tint">
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    )
  }

  return (
    <LedgerTray
      title="All Salary Rules"
      tools={
        <>
          <SearchBox
            key={seenLink ?? ''}
            defaultValue={search}
            label="Search rules"
            placeholder="Search"
            className="sm:w-56"
            onSearch={(v) => {
              setSearch(v)
              setPage(1)
            }}
          />
          <Segmented
            label="Filter rules by status"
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
            icon={Workflow}
            title={filtered ? 'No matching rules' : 'No split rules yet'}
            description={filtered ? 'Try another search or filter.' : 'A rule tells Paysplit how much of each salary goes to a wallet or a person, automatically.'}
            action={
              filtered ? undefined : (
                <Button onClick={onAdd}>
                  <Plus className="size-4" aria-hidden /> Add New Rule
                </Button>
              )
            }
          />
        </LedgerSurface>
      ) : (
        <Refreshing busy={list.isPlaceholderData}>
          <LedgerSurface>
            {/* Tablet and desktop: table. The date and this month's total join as there is room. */}
            <table className="hidden w-full text-left text-sm md:table">
              <caption className="sr-only">Split rules in priority order</caption>
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">Rule name</th>
                  <th scope="col" className="px-3 py-3 font-medium">Destination</th>
                  <th scope="col" className="px-3 py-3 font-medium">Method</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium xl:table-cell">Date created</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Allocated this month</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0 hover:bg-primary-50/50">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        <Priority rule={r} />
                        <span className="font-medium text-ink">{r.name}</span>
                        {r.status === 'paused' && <StatusBadge status="paused" />}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-ink-soft">{destinationText(r)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-ink">{methodText(r)}</td>
                    <td className="hidden whitespace-nowrap px-3 py-2 text-ink-soft xl:table-cell">{formatDateTime(r.createdAt)}</td>
                    <td className="hidden whitespace-nowrap px-3 py-2 font-semibold tabular-nums text-ink lg:table-cell">{thisMonth(r)}</td>
                    <td className="px-3 py-2">{actions(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col divide-y divide-line md:hidden">
              {list.data.items.map((r) => (
                <li key={r.id} className="px-3 pb-1.5 pt-3">
                  <div className="flex items-start gap-3">
                    <Priority rule={r} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{r.name}</p>
                      <p className="truncate text-xs text-muted">{destinationText(r)}</p>
                    </div>
                    <p className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">{methodText(r)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pl-10">
                    <span className="flex min-w-0 items-center gap-2 text-xs text-muted">
                      {r.status === 'paused' && <StatusBadge status="paused" />}
                      {r.allocatedThisMonth !== null && <span className="truncate">{thisMonth(r)} this month</span>}
                    </span>
                    {actions(r)}
                  </div>
                </li>
              ))}
            </ul>
          </LedgerSurface>
          <div className="px-2 pb-1">
            <Pagination info={list.data.pagination} onPageChange={setPage} noun="rules" />
          </div>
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
    </LedgerTray>
  )
}
