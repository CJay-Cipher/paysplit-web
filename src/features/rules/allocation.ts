import { percentOfKobo } from '@/lib/money'
import type { RuleMethod } from './types'

/** Kobo a rule would move out of the salary. Percentages use integer maths (floored). */
export function allocationOf(method: RuleMethod, value: number, baseline: number): number {
  return method === 'fixed' ? Math.round(value) : percentOfKobo(baseline, value)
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
