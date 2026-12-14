import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PagePanel } from '@/components/layout/PagePanel'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { SearchBox } from '@/components/ui/SearchBox'
import { formatLongDate, greeting } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useAdminUsers, useOverview, useSalaryPayments } from './api'
import { useAdminAuth } from './auth-context'
import { PaymentDetailModal } from './PaymentDetailModal'
import { PaymentsTable } from './PaymentsTable'
import { RecentUsersTable } from './RecentUsersTable'
import { StatTile } from './StatTile'
import { UserTiles } from './UserTiles'

const RECENT = 5

const TILES = 'grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4'

function Tiles() {
  const query = useOverview()
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading totals" className={TILES}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[112px] rounded-[1.25rem] sm:h-[132px]" />
        ))}
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <ErrorState error={query.error} title="We couldn't load the totals" onRetry={() => void query.refetch()} className="py-6" />
      </div>
    )
  }
  const o = query.data
  return (
    <div className={TILES}>
      <UserTiles overview={o} />
      <StatTile
        to="/admin/overview/payments"
        label="Total Salary Paid"
        shortLabel="Salary Paid"
        money
        value={o.salaryPaid === null ? '-' : formatKobo(o.salaryPaid)}
        hint={o.recipients === null ? 'Confirmed salaries' : `Paid to ${o.recipients.toLocaleString('en-NG')} ${o.recipients === 1 ? 'user' : 'users'}`}
      />
    </div>
  )
}

/** The line under a short table: how much of the list is showing, and the way to all of it. */
function TrayFooter({ shown, total, noun, to, link }: { shown: number; total: number; noun: string; to: string; link: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-1.5 pt-3 text-[13px] text-muted sm:px-4">
      <p>
        Showing {shown} of {total.toLocaleString('en-NG')} {noun}
      </p>
      <Link to={to} className="inline-flex items-center gap-1 font-medium text-action-ink hover:underline">
        {link} <ChevronRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  )
}

function RecentUsers() {
  const [search, setSearch] = useState('')
  const query = useAdminUsers({ page: 1, limit: RECENT, search })
  return (
    <LedgerTray title="Recent Users" tools={<SearchBox label="Search users" onSearch={setSearch} className="sm:w-56" />}>
      <RecentUsersTable query={query} searching={search !== ''} />
      <TrayFooter shown={query.data?.items.length ?? 0} total={query.data?.pagination.total ?? 0} noun="users" to="/admin/users" link="View full list" />
    </LedgerTray>
  )
}

function RecentPayments() {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const query = useSalaryPayments({ page: 1, limit: RECENT, search })
  return (
    <LedgerTray title="Recent Salary Payments" tools={<SearchBox label="Search salary payments" onSearch={setSearch} className="sm:w-56" />}>
      <PaymentsTable query={query} filtered={search !== ''} onSelect={(p) => setOpen(p.reference)} />
      <TrayFooter shown={query.data?.items.length ?? 0} total={query.data?.pagination.total ?? 0} noun="payments" to="/admin/overview/payments" link="View full ledger" />
      <PaymentDetailModal reference={open} onClose={() => setOpen(null)} />
    </LedgerTray>
  )
}

export default function AdminOverviewPage() {
  const { admin } = useAdminAuth()
  const date = formatLongDate()
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div>
        <h1 className="font-display text-[22px] font-bold tracking-tight text-ink sm:text-[32px] sm:leading-10">{`${greeting()}${admin?.firstName ? `, ${admin.firstName}` : ''}!`}</h1>
        <p className="mt-1 text-[13px] text-muted sm:text-sm">
          <span className="font-semibold text-ink">{date.weekday},</span> {date.rest}
        </p>
      </div>
      <Tiles />
      <PagePanel>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          <RecentUsers />
          <RecentPayments />
        </div>
      </PagePanel>
    </div>
  )
}
