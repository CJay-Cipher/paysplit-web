import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Feedback'
import { ordinal } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useActiveRules, useAdminBeneficiaries, useAdminWallets } from './api'
import { Fit, StatTile } from './StatTile'
import type { AdminUser } from './types'
import type { UserTab } from './userTabs'

const LOADING = <Skeleton className="my-1 h-6 w-14" />

/** A figure that may still be on its way, or may not come. */
function figure<T>(query: { isPending: boolean; isError: boolean; data?: T }, value: (data: T) => ReactNode, hint: (data: T) => ReactNode) {
  if (query.isPending) return { value: LOADING, hint: 'Loading' }
  if (query.isError || query.data === undefined) return { value: '-', hint: "Couldn't load" }
  return { value: value(query.data), hint: hint(query.data) }
}

/** The four figures at the top of a person's page, each opening the tab behind it. */
export function UserStats({ user, onOpen }: { user: AdminUser; onOpen: (tab: UserTab) => void }) {
  const wallets = useAdminWallets(user.id)
  const beneficiaries = useAdminBeneficiaries(user.id, { page: 1, limit: 100, status: 'all', search: '' })
  const rules = useActiveRules(user.id)
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
      <StatTile
        label="Active Wallet"
        onClick={() => onOpen('wallets')}
        {...figure(
          wallets,
          (list) => list.length,
          (list) => {
            const held = formatKobo(list.reduce((sum, w) => sum + w.balance, 0))
            return <Fit full={`Balance ${held}`} short={held} />
          },
        )}
      />
      <StatTile
        label="Saved Beneficiaries"
        shortLabel="Beneficiaries"
        longLabel
        onClick={() => onOpen('beneficiaries')}
        {...figure(
          beneficiaries,
          (list) => list.pagination.total,
          (list) => {
            const categories = new Set(list.items.map((b) => b.categoryName).filter(Boolean)).size
            return categories === 0 ? 'Saved recipients' : `Across ${categories} ${categories === 1 ? 'category' : 'categories'}`
          },
        )}
      />
      <StatTile
        label="Active Split Rule"
        onClick={() => onOpen('split')}
        {...figure(
          rules,
          (list) => list.length,
          () => 'Run on each salary',
        )}
      />
      <StatTile
        label="Expected Salary Date"
        shortLabel="Salary Date"
        longLabel
        money
        onClick={() => onOpen('profile')}
        value={user.payDay === null ? '-' : `${ordinal(user.payDay)} of month`}
        hint={user.salaryAmount === null ? 'No amount given' : `${formatKobo(user.salaryAmount)} expected`}
      />
    </div>
  )
}
