import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useWallets } from '@/features/destinations/api'
import { listOf, toBeneficiary } from '@/features/destinations/normalize'
import { toRule } from '@/features/rules/normalize'
import { toTransaction } from '@/features/transactions/normalize'
import { request } from '@/lib/api'
import { buildResults, MIN_QUERY } from './results'

const schema = z.unknown()

/** What the panel should show for the text typed so far. Asks the server only after a pause. */
export function useSearchResults(query: string) {
  const text = query.trim()
  const [asked, setAsked] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setAsked(text), 300)
    return () => window.clearTimeout(timer)
  }, [text])

  const enabled = asked.length >= MIN_QUERY
  const find = (path: string, extra: Record<string, string> = {}) => async () => listOf(await request(path, { query: { page: 1, limit: 4, search: asked, ...extra }, schema }))
  const transactions = useQuery({ queryKey: ['transactions', 'search', asked], enabled, queryFn: async () => (await find('/transactions')()).map(toTransaction) })
  const beneficiaries = useQuery({ queryKey: ['beneficiaries', 'search', asked], enabled, queryFn: async () => (await find('/beneficiaries', { status: 'all' })()).map(toBeneficiary) })
  const rules = useQuery({ queryKey: ['rules', 'search', asked], enabled, queryFn: async () => (await find('/split-rules', { status: 'all' })()).map(toRule) })
  const wallets = useWallets()

  const sources = [transactions, beneficiaries, rules, wallets]
  const searching = text.length >= MIN_QUERY && (asked !== text || sources.some((s) => s.isFetching))
  // While the pause is running, the server's answers belong to the previous text: leave them out.
  const current = asked === text
  const results = buildResults(text, {
    transactions: current ? transactions.data : undefined,
    wallets: wallets.data,
    beneficiaries: current ? beneficiaries.data : undefined,
    rules: current ? rules.data : undefined,
  })
  return { results, searching, failed: text.length >= MIN_QUERY && current && sources.some((s) => s.isError) }
}
