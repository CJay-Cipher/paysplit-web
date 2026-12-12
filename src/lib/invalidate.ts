import { useQueryClient } from '@tanstack/react-query'
import { ME_KEY } from '@/features/auth/auth-context'

/**
 * Wallets, beneficiaries and split rules all feed each other (a rule links to a destination,
 * a destination shows its rule, the dashboard totals them, onboarding progress counts them).
 * After any change to one of them, call the returned function to refresh the rest.
 */
export function useRefreshAfterChange() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['wallets'] }),
      qc.invalidateQueries({ queryKey: ['wallet-activity'] }),
      qc.invalidateQueries({ queryKey: ['beneficiaries'] }),
      qc.invalidateQueries({ queryKey: ['rules'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
      qc.invalidateQueries({ queryKey: ['transactions'] }),
      qc.invalidateQueries({ queryKey: ME_KEY }),
    ])
}
