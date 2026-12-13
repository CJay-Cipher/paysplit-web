import type { Beneficiary, Wallet } from '@/features/destinations/types'
import type { SplitRule } from '@/features/rules/types'
import type { Transaction } from '@/features/transactions/normalize'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'

export type ResultKind = 'page' | 'transaction' | 'wallet' | 'beneficiary' | 'rule'

export interface SearchResult {
  id: string
  group: string
  kind: ResultKind
  title: string
  detail?: string
  trailing?: string
  /** Where picking it goes; a transaction opens its details in place instead */
  to?: string
  transactionId?: string
}

/** Shortest text worth asking the server about. */
export const MIN_QUERY = 2
const PER_GROUP = 4

const PAGES = [
  { to: '/dashboard', title: 'Dashboard', words: 'home overview balance split run' },
  { to: '/transactions', title: 'Transactions', words: 'history statement export receipt csv pdf' },
  { to: '/destinations', title: 'Destinations', words: 'wallets beneficiaries accounts savings' },
  { to: '/split-rules', title: 'Split Rules', words: 'salary allocation percentage priority' },
  { to: '/notifications', title: 'Notifications', words: 'alerts messages' },
  { to: '/settings', title: 'Profile & Settings', words: 'password account details salary income photo' },
  { to: '/kyc', title: 'Verify identity', words: 'kyc bvn nin passport licence verification' },
]

export function pageResults(query: string): SearchResult[] {
  const q = query.trim().toLowerCase()
  return PAGES.filter((p) => !q || `${p.title} ${p.words}`.toLowerCase().includes(q)).map((p) => ({ id: `page:${p.to}`, group: q ? 'Pages' : 'Go to', kind: 'page', title: p.title, to: p.to }))
}

export interface Found {
  transactions?: Transaction[]
  wallets?: Wallet[]
  beneficiaries?: Beneficiary[]
  rules?: SplitRule[]
}

/** Every row the panel shows, in order, so the arrow keys walk the same list the eye does. */
export function buildResults(query: string, found: Found): SearchResult[] {
  const q = query.trim()
  if (q.length < MIN_QUERY) return pageResults(q)
  const has = (...values: (string | null | undefined)[]) => values.some((v) => v?.toLowerCase().includes(q.toLowerCase()))
  const transactions = (found.transactions ?? []).slice(0, PER_GROUP).map(
    (t): SearchResult => ({
      id: `tx:${t.id}`,
      group: 'Transactions',
      kind: 'transaction',
      title: t.subtitle ?? t.title,
      detail: [formatDate(t.createdAt), t.reference].filter(Boolean).join(' · '),
      trailing: formatKobo(t.direction === 'out' ? -t.amount : t.amount, { signed: true }),
      transactionId: t.id,
    }),
  )
  // The wallet list comes whole, so it is matched here; the others are searched by the server.
  const wallets = (found.wallets ?? [])
    .filter((w) => has(w.name, w.categoryName))
    .slice(0, PER_GROUP)
    .map((w): SearchResult => ({ id: `wallet:${w.id}`, group: 'Wallets', kind: 'wallet', title: w.name, detail: w.categoryName ?? 'Uncategorised', trailing: formatKobo(w.balance), to: `/destinations/wallets/${w.id}` }))
  const beneficiaries = (found.beneficiaries ?? []).slice(0, PER_GROUP).map(
    (b): SearchResult => ({ id: `beneficiary:${b.id}`, group: 'Beneficiaries', kind: 'beneficiary', title: b.name, detail: [b.bankName, b.accountNumber].filter(Boolean).join(' · '), to: `/destinations/beneficiaries/${b.id}` }),
  )
  const rules = (found.rules ?? []).slice(0, PER_GROUP).map(
    (r): SearchResult => ({ id: `rule:${r.id}`, group: 'Split rules', kind: 'rule', title: r.name, detail: r.destinationName ?? undefined, to: `/split-rules?search=${encodeURIComponent(r.name)}` }),
  )
  const all: SearchResult[] = transactions.length
    ? [...transactions, { id: 'tx:all', group: 'Transactions', kind: 'transaction', title: `See all transactions for “${q}”`, to: `/transactions?search=${encodeURIComponent(q)}` }]
    : []
  return [...pageResults(q), ...all, ...wallets, ...beneficiaries, ...rules]
}
