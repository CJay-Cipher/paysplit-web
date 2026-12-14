import { useState, type ReactNode } from 'react'
import { UserX } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Segmented, type TabItem } from '@/components/ui/Tabs'
import { ApiError } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useAdminUser } from './api'
import { PaySalaryModal } from './PaySalaryModal'
import type { AdminUser } from './types'
import { UserBeneficiariesTab } from './UserBeneficiariesTab'
import { UserProfileTab } from './UserProfileTab'
import { UserRulesTab } from './UserRulesTab'
import { UserStats } from './UserStats'
import { USER_TABS, type UserTab } from './userTabs'
import { UserTransactionsTab } from './UserTransactionsTab'
import { UserWalletsTab } from './UserWalletsTab'

const TABS: TabItem<UserTab>[] = [
  { value: 'transactions', label: 'Transactions' },
  { value: 'split', label: 'Split' },
  { value: 'wallets', label: 'Wallets' },
  { value: 'beneficiaries', label: 'Beneficiary' },
  {
    value: 'profile',
    label: (
      <>
        Profile<span className="max-sm:hidden"> &amp; Verification</span>
      </>
    ),
  },
]

const CONTENT: Record<UserTab, (userId: string) => ReactNode> = {
  transactions: (id) => <UserTransactionsTab userId={id} />,
  split: (id) => <UserRulesTab userId={id} />,
  wallets: (id) => <UserWalletsTab userId={id} />,
  beneficiaries: (id) => <UserBeneficiariesTab userId={id} />,
  profile: (id) => <UserProfileTab userId={id} />,
}

function Header({ user, onPay }: { user: AdminUser; onPay: () => void }) {
  const facts = [user.country && `Country: ${user.country}`, user.joinedAt && `Joined: ${formatDate(user.joinedAt)}`].filter(Boolean)
  return (
    <section aria-label="Profile summary" className="flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Avatar src={user.profileImageUrl} firstName={user.firstName} lastName={user.lastName} className="size-14 text-lg sm:size-20 sm:text-2xl" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-ink [overflow-wrap:anywhere] sm:text-[28px]">{user.name}</h2>
            <Badge tone={user.verified ? 'success' : 'warning'}>{user.verified ? 'Verified' : 'Unverified'}</Badge>
          </div>
          <p className="truncate text-[13px] text-ink-soft sm:text-base">{user.email}</p>
          {facts.length > 0 && (
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted sm:text-[13px]">
              {facts.map((fact) => (
                <span key={String(fact)} className="whitespace-nowrap">
                  {fact}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
      {user.payIn.paidThisMonth ? (
        <p className="shrink-0 text-[13px] font-medium text-success-ink">Salary paid this month</p>
      ) : user.payIn.eligible ? (
        <Button size="sm" className="shrink-0 max-sm:w-full" onClick={onPay}>
          Review salary
        </Button>
      ) : (
        <p className="text-[13px] text-muted sm:max-w-[220px] sm:text-right">
          <span className="font-medium text-ink">Not eligible for salary.</span> {user.payIn.reason}
        </p>
      )}
    </section>
  )
}

export default function UserDetailPage() {
  const { userId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [paying, setPaying] = useState(false)
  const query = useAdminUser(userId)
  const tab: UserTab = USER_TABS.find((t) => t === params.get('tab')) ?? 'transactions'
  const setTab = (next: UserTab) => setParams(next === 'transactions' ? {} : { tab: next }, { replace: true })
  const user = query.data
  const header = <PageHeader title="Users" crumbs={[{ label: 'Overview', to: '/admin/overview' }, { label: 'Manage Users', to: '/admin/users' }, { label: user?.name ?? 'User' }]} />

  if (query.isPending) {
    return (
      <>
        {header}
        <div role="status" aria-label="Loading user" className="flex flex-col gap-4">
          <Skeleton className="h-28 rounded-[1.25rem]" />
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[112px] rounded-[1.25rem] sm:h-[132px]" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-[1.25rem]" />
        </div>
      </>
    )
  }
  if (!user) {
    const missing = query.error instanceof ApiError && query.error.status === 404
    return (
      <>
        {header}
        <div className="rounded-[1.25rem] border border-line bg-surface">
          {missing ? (
            <EmptyState
              icon={UserX}
              title="User not found"
              description="This account may have been removed, or the link is wrong."
              action={
                <Link to="/admin/users" className="text-sm font-medium text-action-ink hover:underline">
                  Back to all users
                </Link>
              }
            />
          ) : (
            <ErrorState error={query.error} title="We couldn't load this user" onRetry={() => void query.refetch()} />
          )}
        </div>
      </>
    )
  }

  return (
    <>
      {header}
      <div className="flex flex-col gap-4 sm:gap-6">
        <Header user={user} onPay={() => setPaying(true)} />
        <UserStats user={user} onOpen={setTab} />
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented label="User sections" value={tab} onValueChange={setTab} items={TABS} size="sm" className="self-start border border-line" />
          <PagePanel>
            <div key={tab} className="tab-enter flex flex-col gap-4">
              {CONTENT[tab](user.id)}
            </div>
          </PagePanel>
        </div>
      </div>
      <PaySalaryModal user={paying ? user : null} onClose={() => setPaying(false)} onUserPage />
    </>
  )
}
