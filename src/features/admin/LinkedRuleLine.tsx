import { StatusBadge } from '@/components/ui/Badge'
import { describeMethod } from '@/features/rules/describe'
import type { SplitRule } from '@/features/rules/types'

/** The rule that feeds a wallet or a recipient, on one line. */
export function LinkedRuleLine({ rule }: { rule: SplitRule | undefined }) {
  if (!rule) return <p className="text-[13px] text-ink-soft">No split rule</p>
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
      <span className="font-semibold text-ink">{describeMethod(rule)}</span>
      <span>Priority {rule.priority}</span>
      {rule.status === 'paused' && <StatusBadge status="paused" />}
    </p>
  )
}
