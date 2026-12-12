import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import { toTransaction, type Transaction } from '@/features/transactions/normalize'
import { listOf } from '@/features/destinations/normalize'

/** Split-run objects are not in the OpenAPI file, so every field is read tolerantly. */
export interface SplitRun {
  id: string
  createdAt: string | null
  trigger: 'manual' | 'scheduled' | 'unknown'
  status: string
  /** Kobo moved in this run, when the API says */
  totalAmount: number | null
  applied: number | null
  skipped: number | null
}

export interface SkippedRule {
  name: string
  reason: string
}

export interface SplitRunDetail extends SplitRun {
  transactions: Transaction[]
  skippedRules: SkippedRule[]
}

export function toSplitRun(raw: Raw): SplitRun {
  const trigger = (str(raw, 'trigger', 'triggeredBy', 'source', 'type') ?? '').toLowerCase()
  const transactions = Array.isArray(raw.transactions) ? raw.transactions.length : null
  const skippedList = Array.isArray(raw.skippedRules) ? raw.skippedRules.length : null
  return {
    id: str(raw, 'id') ?? '',
    createdAt: str(raw, 'createdAt', 'startedAt', 'ranAt'),
    trigger: trigger.includes('manual') || trigger.includes('now') ? 'manual' : trigger.includes('sched') || trigger.includes('auto') ? 'scheduled' : 'unknown',
    status: (str(raw, 'status') ?? 'completed').toLowerCase(),
    totalAmount: num(raw, 'totalAmount', 'totalAllocated', 'totalSplit', 'amount'),
    applied: num(raw, 'rulesApplied', 'appliedRules', 'appliedCount', 'successCount') ?? transactions,
    skipped: num(raw, 'rulesSkipped', 'skippedCount') ?? skippedList,
  }
}

export function toSplitRunDetail(payload: unknown): SplitRunDetail {
  const raw: Raw = isRaw(payload) ? (isRaw(payload.splitRun) ? payload.splitRun : isRaw(payload.run) ? payload.run : payload) : {}
  const skipped = listOf(raw.skippedRules).map((r): SkippedRule => {
    const rule = obj(r, 'rule')
    return { name: str(r, 'ruleName', 'name') ?? (rule ? str(rule, 'name') : null) ?? 'Split rule', reason: str(r, 'reason', 'message', 'code') ?? 'Skipped' }
  })
  return { ...toSplitRun(raw), transactions: listOf(raw.transactions).map(toTransaction), skippedRules: skipped }
}

/** "INSUFFICIENT_BALANCE" -> "Insufficient balance" */
export function readableReason(reason: string): string {
  const text = reason.replace(/_/g, ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}
