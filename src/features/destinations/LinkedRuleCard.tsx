import { Link } from 'react-router-dom'
import { Workflow } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { formatKobo } from '@/lib/money'
import type { LinkedRule } from './types'

function describe(rule: LinkedRule): string {
  if (rule.value === null || rule.method === 'unknown') return 'Split rule'
  return rule.method === 'percentage' ? `${rule.value}% of salary` : `${formatKobo(rule.value)} fixed`
}

interface Props {
  rule: LinkedRule | null
  /** Where "Create rule" should send the person, e.g. `wallet` or `beneficiary` */
  kind: 'wallet' | 'beneficiary'
  destinationId: string
}

export function LinkedRuleCard({ rule, kind, destinationId }: Props) {
  return (
    <Card className="p-3.5 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-50 text-action-ink">
            <Workflow className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-semibold">Linked rule</h2>
            {rule ? (
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                {rule.name} · {describe(rule)}
                {rule.status !== 'unknown' && <StatusBadge status={rule.status} />}
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-ink-soft">No rule yet. Create one so your salary is split here automatically.</p>
            )}
          </div>
        </div>
        <Link to={rule ? `/split-rules?edit=${encodeURIComponent(rule.id)}` : `/split-rules?new=${kind}&id=${encodeURIComponent(destinationId)}`}>
          <Button variant={rule ? 'outline' : 'primary'} className="w-full sm:w-auto">
            {rule ? 'Reconfigure Rule' : 'Create Rule'}
          </Button>
        </Link>
      </div>
    </Card>
  )
}
