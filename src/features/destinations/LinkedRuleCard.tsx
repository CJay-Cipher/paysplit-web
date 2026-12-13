import { Plus, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import type { LinkedRule } from './types'

function describe(rule: LinkedRule): string {
  if (rule.value === null || rule.method === 'unknown') return rule.name
  return rule.method === 'percentage' ? `${rule.value}% of salary` : `${formatKobo(rule.value)} fixed`
}

interface Props {
  rule: LinkedRule | null
  /** Where "Create rule" should send the person, e.g. `wallet` or `beneficiary` */
  kind: 'wallet' | 'beneficiary'
  destinationId: string
  /** For a narrow column: the button goes under the value */
  stacked?: boolean
}

const BUTTON =
  'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control px-4 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2'

export function LinkedRuleCard({ rule, kind, destinationId, stacked }: Props) {
  return (
    <section aria-labelledby="linked-rule">
      <h2 id="linked-rule" className="mb-2 px-1 text-[15px] font-semibold text-ink">
        Linked rule
      </h2>
      <div className={cn('flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-3 sm:p-4', !stacked && 'sm:flex-row sm:items-center sm:justify-between')}>
        {rule ? (
          <div className="min-w-0">
            <p className="text-[13px] text-muted">Allocation method &amp; value</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold text-ink">
              {describe(rule)}
              {rule.status !== 'unknown' && <StatusBadge status={rule.status} />}
            </p>
            {rule.value !== null && rule.method !== 'unknown' && <p className="mt-0.5 truncate text-[13px] text-muted">{rule.name}</p>}
          </div>
        ) : (
          <p className="text-sm text-ink-soft">No rule yet. Create one so your salary is split here automatically.</p>
        )}
        <div className={cn('flex flex-col gap-2', !stacked && 'sm:flex-row sm:items-center sm:gap-4')}>
          {rule?.updatedAt && <p className={cn('text-[13px] text-muted', stacked && 'order-last')}>Last modified: {formatDate(rule.updatedAt)}</p>}
          <Link
            to={rule ? `/split-rules?edit=${encodeURIComponent(rule.id)}` : `/split-rules?new=${kind}&id=${encodeURIComponent(destinationId)}`}
            className={cn(BUTTON, rule ? 'border border-action/40 bg-surface text-action-ink hover:bg-primary-50' : 'bg-action text-white hover:bg-action-hover')}
          >
            {rule ? <RotateCcw className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {rule ? 'Reconfigure Rule' : 'Create Rule'}
          </Link>
        </div>
      </div>
    </section>
  )
}
