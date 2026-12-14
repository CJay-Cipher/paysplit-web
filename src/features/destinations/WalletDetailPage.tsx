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
import { LedgerTable } from '@/features/transactions/LedgerTable'
import { TransactionDetailModal } from '@/features/transactions/TransactionDetailModal'
import { formatKobo } from '@/lib/money'
import { useDeleteWallet, useWallet, useWalletHistory } from './api'
import { DetailHeading } from './DetailHeading'
import { GoalBar } from './GoalBar'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { LinkedRuleCard } from './LinkedRuleCard'
import { MoveMoneyModal } from './MoveMoneyModal'
import { PagePanel } from '@/components/layout/PagePanel'
import { WalletFormModal } from './WalletFormModal'

type Filter = 'all' | 'allocated' | 'moved'

/** Two tiles a row on phones, with the balance and the goal across the full width. */
const TILES = 'grid grid-cols-2 gap-3 lg:grid-cols-4'
const WIDE = 'col-span-2 sm:col-span-1'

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
  const [openId, setOpenId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (wallet.isPending) {
    return (
      <div role="status" aria-label="Loading wallet">
        <Skeleton className="mb-4 h-14 w-48 sm:mb-6" />
        <PagePanel>
          <Skeleton className="h-10 w-full sm:w-64" />
          <div className={TILES}>
            <Skeleton className={`h-24 rounded-[1.25rem] sm:h-32 ${WIDE}`} />
            <Skeleton className="h-24 rounded-[1.25rem] sm:h-32" />
            <Skeleton className="h-24 rounded-[1.25rem] sm:h-32" />
            <Skeleton className={`h-24 rounded-[1.25rem] sm:h-32 ${WIDE}`} />
          </div>
          <Skeleton className="h-24 rounded-[1.25rem]" />
          <Skeleton className="h-72 rounded-[1.25rem]" />
        </PagePanel>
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
      <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations', to: '/destinations' }, { label: w.name }]} />

      <PagePanel>
        <DetailHeading
          name={w.name}
          back={{ to: '/destinations', label: 'Back to wallets' }}
          actions={
            <>
              <Button onClick={() => setMoveOpen(true)} className="flex-1 sm:order-2 sm:flex-none">
                <ArrowDownToLine className="size-4" aria-hidden />
                <span>
                  Move<span className="max-sm:sr-only"> to Salary Account</span>
                </span>
              </Button>
              <Button variant="outline" onClick={() => setEditOpen(true)} className="flex-1 sm:order-1 sm:flex-none">
                <Pencil className="size-4" aria-hidden />
                <span>
                  Edit<span className="max-[359px]:sr-only"> Wallet</span>
                </span>
              </Button>
              <Button variant="ghost" aria-label={`Delete ${w.name}`} className="text-danger-ink hover:bg-danger-tint sm:order-3" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </>
          }
        />
        <KycNotice restricted="You cannot move money from this wallet to your salary account until you are verified." />

        <div className={TILES}>
          <StatCard className={WIDE} label="Available Balance" value={formatKobo(w.balance)} hint={w.pending ? `${formatKobo(w.pending)} pending` : 'Available in wallet'} />
          <StatCard label="Total Allocated" value={w.totalAllocated === null ? '—' : formatKobo(w.totalAllocated)} hint="From your salary" />
          <StatCard label="Total Moved Back" value={w.totalMovedBack === null ? '—' : formatKobo(w.totalMovedBack)} hint="To your salary account" />
          <StatCard className={WIDE} label="Goal Progress" value={w.progress === null ? 'No target' : undefined}>
            {w.progress !== null && w.target !== null && (
              <>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 text-[13px] text-ink-soft">
                  <span>Target: {formatKobo(w.target)}</span>
                  <span className="font-semibold text-ink">{w.progress}%</span>
                </div>
                <GoalBar value={w.progress} label={`${w.name} progress to target`} />
              </>
            )}
          </StatCard>
        </div>

        <LinkedRuleCard rule={w.rule} kind="wallet" destinationId={w.id} />

        <LedgerTray
          title="Wallet Transaction History"
          tools={
            <>
              <SearchBox
                label="Search wallet history"
                placeholder="Search"
                className="sm:w-56"
                onSearch={(v) => {
                  setSearch(v)
                  setPage(1)
                }}
              />
              <Segmented
                label="Filter history"
                fill
                className="border border-line"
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
            </>
          }
        >
          <LedgerTable
            query={history}
            onPageChange={setPage}
            onSelect={(item) => setOpenId(item.id)}
            caption="Wallet history"
            noun="activity entries"
            emptyTitle={search ? 'No matching transactions' : 'No transactions yet'}
            emptyDescription={search ? 'Try a different search.' : 'Allocations from your salary and money you move back will appear here.'}
          />
        </LedgerTray>
      </PagePanel>

      <TransactionDetailModal id={openId} onClose={() => setOpenId(null)} />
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
