import { percentOfKobo } from '@/lib/money'
import type { RuleMethod, SplitRule } from './types'

/** Kobo a rule would move out of the salary. Percentages use integer maths (floored). */
export function allocationOf(method: RuleMethod, value: number, baseline: number): number {
  return method === 'fixed' ? Math.round(value) : percentOfKobo(baseline, value)
}

export interface Segment {
  id: string
  label: string
  /** Kobo */
  amount: number
  /** Percent of the salary, for the width of the slice */
  share: number
}

/** The active rules as slices of the salary, in the order they run. The slices never add past the whole. */
export function allocationSegments(rules: SplitRule[], baseline: number): Segment[] {
  if (baseline <= 0) return []
  let used = 0
  return rules
    .filter((r) => r.status === 'active')
    .sort((a, b) => a.priority - b.priority || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id))
    .flatMap((r) => {
      const amount = allocationOf(r.method, r.value, baseline)
      const share = Math.min(100 - used, (amount / baseline) * 100)
      if (share <= 0) return []
      used += share
      return [{ id: r.id, label: r.destinationName ?? r.name, amount, share }]
    })
}

export interface AllocationCheck {
  /** Kobo still unallocated before this rule is counted */
  available: number
  /** Kobo left after this rule (can be negative when over) */
  remainingAfter: number
  exceedsBy: number
  ok: boolean
}

/**
 * Does the rule fit in the salary?
 * `totalAllocated` is the server's figure for all active rules; when editing an active rule,
 * pass its current allocation as `ownCurrent` so it is not counted twice.
 */
export function checkAllocation(args: { baseline: number; totalAllocated: number; ownCurrent: number; allocation: number }): AllocationCheck {
  const available = args.baseline - (args.totalAllocated - args.ownCurrent)
  const remainingAfter = available - args.allocation
  return { available, remainingAfter, exceedsBy: Math.max(0, -remainingAfter), ok: remainingAfter >= 0 }
}
