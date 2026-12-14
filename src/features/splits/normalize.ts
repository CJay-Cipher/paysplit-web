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
  /** Kobo the rule asked for, when the API says */
  requested: number | null
  /** Kobo that was left when its turn came, when the API says */
  available: number | null
}

export interface SplitRunDetail extends SplitRun {
  transactions: Transaction[]
  skippedRules: SkippedRule[]
}

/** Skipped rules come as `skipped` from the live API. */
function skippedOf(raw: Raw): unknown[] | null {
  if (Array.isArray(raw.skippedRules)) return raw.skippedRules
  return Array.isArray(raw.skipped) ? raw.skipped : null
}

export function toSplitRun(raw: Raw): SplitRun {
  const trigger = (str(raw, 'trigger', 'triggeredBy', 'source', 'type') ?? '').toLowerCase()
  const transactions = Array.isArray(raw.transactions) ? raw.transactions.length : null
  const skippedList = skippedOf(raw)?.length ?? null
  // The live API gives the two halves of the total and no total.
  const toWallets = num(raw, 'toWallets')
  const toBeneficiaries = num(raw, 'toBeneficiaries')
  const halves = toWallets === null && toBeneficiaries === null ? null : (toWallets ?? 0) + (toBeneficiaries ?? 0)
  const totalAmount = num(raw, 'totalAmount', 'totalAllocated', 'totalSplit', 'amount') ?? halves
  return {
    id: str(raw, 'id') ?? '',
    createdAt: str(raw, 'createdAt', 'startedAt', 'ranAt'),
    trigger: trigger.includes('manual') || trigger.includes('now') ? 'manual' : trigger.includes('sched') || trigger.includes('auto') ? 'scheduled' : 'unknown',
    status: (str(raw, 'status') ?? 'completed').toLowerCase(),
    totalAmount,
    // A list row has no transactions; with nothing moved, nothing was applied.
    applied: num(raw, 'rulesApplied', 'appliedRules', 'appliedCount', 'successCount') ?? transactions ?? (totalAmount === 0 ? 0 : null),
    skipped: num(raw, 'rulesSkipped', 'skippedCount') ?? skippedList,
  }
}

export function toSplitRunDetail(payload: unknown): SplitRunDetail {
  const raw: Raw = isRaw(payload) ? (isRaw(payload.splitRun) ? payload.splitRun : isRaw(payload.run) ? payload.run : payload) : {}
  const skipped = listOf(skippedOf(raw)).map((r): SkippedRule => {
    const rule = obj(r, 'rule')
    return {
      name: str(r, 'ruleName', 'name') ?? (rule ? str(rule, 'name') : null) ?? 'Split rule',
      reason: str(r, 'reason', 'message', 'code') ?? 'Skipped',
      requested: num(r, 'requestedAmount', 'requested', 'ruleAmount', 'amount'),
      available: num(r, 'availableAmount', 'available', 'availableBalance', 'remainingBalance', 'remaining'),
    }
  })
  return { ...toSplitRun(raw), transactions: listOf(raw.transactions).map(toTransaction), skippedRules: skipped }
}

/** "INSUFFICIENT_BALANCE" -> "Insufficient balance" */
export function readableReason(reason: string): string {
  if (/^insufficient[_ ](balance|funds)$/i.test(reason.trim())) return 'Insufficient funds'
  const text = reason.replace(/_/g, ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export interface RunOutcome {
  label: 'Successful' | 'Partially completed' | 'Failed' | 'Pending'
  tone: 'success' | 'warning' | 'danger'
}

/**
 * The words the product uses for a whole split: Successful when everything went through,
 * Partially completed when something went through and something was skipped or failed,
 * Failed when nothing did, Pending while transfers are still being confirmed.
 */
export function runOutcome(run: Pick<SplitRun, 'status' | 'applied' | 'skipped'>): RunOutcome {
  const status = run.status
  if (status.includes('pend') || status.includes('process') || status.includes('retry')) return { label: 'Pending', tone: 'warning' }
  const applied = run.applied ?? (status.includes('fail') ? 0 : 1)
  const skipped = run.skipped ?? 0
  if (status.includes('partial')) return { label: 'Partially completed', tone: 'warning' }
  if (applied === 0 && (skipped > 0 || status.includes('fail'))) return { label: 'Failed', tone: 'danger' }
  if (skipped > 0 || status.includes('fail')) return { label: 'Partially completed', tone: 'warning' }
  return { label: 'Successful', tone: 'success' }
}
