import type { SplitRule } from './types'

export interface PreviewRow {
  id: string
  name: string
  destination: string
  priority: number
  /** Kobo the rule asks for */
  requested: number
  /** Whether the money in the account is enough when this rule's turn comes */
  runs: boolean
}

export interface RunPreview {
  rows: PreviewRow[]
  /** Kobo that would be sent */
  allocated: number
  /** Kobo left in the salary account afterwards */
  remaining: number
}

/**
 * An estimate of what "Run split now" will do, worked out the way the product defines it:
 * active rules in priority order (older rule first on a tie), each checked against what is
 * left after the earlier ones, and skipped whole when it cannot be fully paid. Percentages
 * apply to the current salary balance, which is how the API runs a manual split.
 * Everything is whole kobo, so nothing can round up past the money available.
 */
export function previewRun(rules: SplitRule[], balance: number): RunPreview {
  const active = rules
    .filter((r) => r.status === 'active')
    .sort((a, b) => a.priority - b.priority || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id))
  let left = Math.max(0, balance)
  let allocated = 0
  const rows = active.map((r): PreviewRow => {
    const requested = r.method === 'fixed' ? r.value : Math.floor((Math.max(0, balance) * Math.round(r.value * 100)) / 10_000)
    const runs = requested > 0 && requested <= left
    if (runs) {
      left -= requested
      allocated += requested
    }
    return { id: r.id, name: r.name, destination: r.destinationName ?? (r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'), priority: r.priority, requested, runs }
  })
  return { rows, allocated, remaining: left }
}
