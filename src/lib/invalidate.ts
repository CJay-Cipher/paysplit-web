import { useQueryClient, type Query, type QueryClient, type QueryKey } from '@tanstack/react-query'
import { ME_KEY } from '@/features/auth/auth-context'

/**
 * Wallets, beneficiaries and split rules all feed each other (a rule links to a destination,
 * a destination shows its rule, the dashboard totals them, onboarding progress counts them).
 * After any change to one of them, call the returned function to refresh the rest.
 */
export function useRefreshAfterChange() {
  const qc = useQueryClient()
  return () => refreshAll(qc)
}

/**
 * The same, after a delete. Nothing under `gone` is asked for again: its page stays open for a
 * moment, and the server's "not found" would flash up there as a failure to load.
 */
export function useRefreshAfterDelete() {
  const qc = useQueryClient()
  return (gone: QueryKey) => refreshAll(qc, gone)
}

function refreshAll(qc: QueryClient, gone?: QueryKey) {
  // still marked out of date, so anything that opens it later asks and is told
  if (gone) void qc.invalidateQueries({ queryKey: gone, refetchType: 'none' })
  const predicate = (query: Query) => !gone?.every((part, i) => query.queryKey[i] === part)
  const keys: QueryKey[] = [['wallets'], ['wallet-activity'], ['beneficiaries'], ['rules'], ['dashboard'], ['transactions'], ME_KEY]
  return Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey, predicate })))
}
