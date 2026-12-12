import type { Transaction } from './normalize'

export interface StatementTotals {
  /** Kobo that arrived, successful transactions only */
  moneyIn: number
  /** Kobo that left, successful transactions only */
  moneyOut: number
  /** How many rows were counted (successful) */
  counted: number
  /** Rows listed but not counted: pending, failed or reversed */
  notCounted: number
}

/**
 * Statement totals only count successful transactions, so pending, failed and reversed rows
 * stay visible for traceability without changing the totals.
 */
export function statementTotals(items: Transaction[]): StatementTotals {
  const totals: StatementTotals = { moneyIn: 0, moneyOut: 0, counted: 0, notCounted: 0 }
  for (const t of items) {
    if (t.status !== 'success') {
      totals.notCounted += 1
      continue
    }
    totals.counted += 1
    if (t.direction === 'in') totals.moneyIn += t.amount
    else totals.moneyOut += t.amount
  }
  return totals
}

/** The query string the statement page reads, so the PDF matches whatever filters are on screen. */
export function statementQuery(f: { type?: string; status?: string; search?: string; from?: string; to?: string }): string {
  const q = new URLSearchParams()
  if (f.type && f.type !== 'all') q.set('type', f.type)
  if (f.status && f.status !== 'all') q.set('status', f.status)
  if (f.search) q.set('search', f.search)
  if (f.from) q.set('from', f.from)
  if (f.to) q.set('to', f.to)
  const text = q.toString()
  return text ? `?${text}` : ''
}
