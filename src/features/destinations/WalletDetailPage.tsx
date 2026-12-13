import { useState } from 'react'
import { ArrowDownToLine, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { SearchBox } from '@/components/ui/SearchBox'
import { StatCard } from '@/components/ui/StatCard'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { PageHeader } from '@/components/layout/PageHeader'
import { KycNotice } from '@/features/kyc/KycNotice'
import { formatKobo } from '@/lib/money'
import { ActivityList } from './ActivityList'
import { useDeleteWallet, useWallet, useWalletHistory } from './api'
import { LinkedRuleCard } from './LinkedRuleCard'
import { MoveMoneyModal } from './MoveMoneyModal'
import { WalletFormModal } from './WalletFormModal'

type Filter = 'all' | 'allocated' | 'moved'

export default function WalletDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const wallet = useWallet(id)
  const remove = useDeleteWallet()
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const history = useWalletHistory(id, { page, filter, search })
  const [editOpen, setEditOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (wallet.isPending) {
    return (
      <div role="status" aria-label="Loading wallet" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-40 sm:h-10 sm:w-64" />
        <Skeleton className="h-10 w-full sm:h-11 sm:w-72" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-[1.25rem] sm:h-28" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-[1.5rem]" />
      </div>
    )
  }
  if (wallet.isError) {
    return (
      <Card>
        <ErrorState error={wallet.error} title="We couldn't load this wallet" onRetry={() => void wallet.refetch()} />
        <p className="pb-6 text-center text-sm">
          <Link to="/destinations" className="font-medium text-action-ink hover:underline">
            Back to destinations
          </Link>
        </p>
      </Card>
    )
  }

  const w = wallet.data

  return (
    <>
      <PageHeader
        title={w.name}
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations', to: '/destinations' }, { label: w.name }]}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditOpen(true)} className="flex-1 sm:flex-none">
              <Pencil className="size-4" aria-hidden /> Edit Wallet
            </Button>
            <Button onClick={() => setMoveOpen(true)} className="order-first w-full sm:order-none sm:w-auto">
              <ArrowDownToLine className="size-4" aria-hidden /> Move to Salary Account
            </Button>
            <Button variant="ghost" aria-label={`Delete ${w.name}`} className="text-danger-ink hover:bg-danger-tint" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-4 sm:gap-5">
        <KycNotice restricted="Moving money from this wallet back to your salary account is on hold until then." />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Available Balance" value={formatKobo(w.balance)} hint={w.pending ? `${formatKobo(w.pending)} pending` : undefined} />
          <StatCard label="Total Allocated" value={w.totalAllocated === null ? '—' : formatKobo(w.totalAllocated)} />
          <StatCard label="Total Moved Back" value={w.totalMovedBack === null ? '—' : formatKobo(w.totalMovedBack)} />
          <StatCard
            label="Goal Progress"
            value={w.progress === null ? 'No target' : `${w.progress}%`}
            hint={w.target === null ? undefined : `Target ${formatKobo(w.target)}`}
          />
        </div>

        <LinkedRuleCard rule={w.rule} kind="wallet" destinationId={w.id} />

        <Card className="p-3 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-[15px] font-semibold sm:text-lg">Wallet Transaction History</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Segmented
                label="Filter history"
                size="sm"
                fill
                value={filter}
                onValueChange={(v) => {
                  setFilter(v)
                  setPage(1)
                }}
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'allocated', label: 'Allocated' },
                  { value: 'moved', label: 'Moved' },
                ]}
              />
              <SearchBox
                label="Search wallet history"
                placeholder="Search history"
                className="sm:w-64"
                onSearch={(v) => {
                  setSearch(v)
                  setPage(1)
                }}
              />
            </div>
          </div>
          <ActivityList
            query={history}
            onPageChange={setPage}
            showSubtitle={false}
            emptyTitle={search ? 'No matching transactions' : 'No transactions yet'}
            emptyDescription={search ? 'Try a different search.' : 'Allocations from your salary and money you move back will appear here.'}
          />
        </Card>
      </div>

      <WalletFormModal open={editOpen} onOpenChange={setEditOpen} wallet={w} />
      <MoveMoneyModal open={moveOpen} onOpenChange={setMoveOpen} wallet={w} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this wallet?"
        description="Only an empty wallet can be deleted. Move any balance back to your salary account first."
        confirmLabel="Delete wallet"
        onConfirm={async () => {
          await remove.mutateAsync(w.id)
          toast.success('Wallet deleted.')
          navigate('/destinations', { replace: true })
        }}
      />
    </>
  )
}
