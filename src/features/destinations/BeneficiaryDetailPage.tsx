import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { SearchBox } from '@/components/ui/SearchBox'
import { StatCard } from '@/components/ui/StatCard'
import { useToast } from '@/components/ui/toast-context'
import { PageHeader } from '@/components/layout/PageHeader'
import { KycNotice } from '@/features/kyc/KycNotice'
import { LedgerTable } from '@/features/transactions/LedgerTable'
import { TransactionDetailModal } from '@/features/transactions/TransactionDetailModal'
import { formatKobo } from '@/lib/money'
import { AccountCard } from './AccountCard'
import { useBeneficiary, useBeneficiaryHistory, useDeleteBeneficiary } from './api'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { DetailHeading } from './DetailHeading'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { LinkedRuleCard } from './LinkedRuleCard'
import { PagePanel } from '@/components/layout/PagePanel'

const LIST = '/destinations?tab=beneficiaries'
/** Recipient details beside their history on wide screens; above it, two across, when there is less room. */
const LAYOUT = 'grid grid-cols-1 items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]'
const SIDE = 'grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-1'

export default function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const beneficiary = useBeneficiary(id)
  const remove = useDeleteBeneficiary()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const history = useBeneficiaryHistory(id, { page, search })
  const [openId, setOpenId] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (beneficiary.isPending) {
    return (
      <div role="status" aria-label="Loading recipient">
        <Skeleton className="mb-4 h-14 w-48 sm:mb-6" />
        <PagePanel>
          <Skeleton className="h-10 w-full sm:w-64" />
          <div className={LAYOUT}>
            <div className={SIDE}>
              <Skeleton className="h-28 rounded-[1.25rem]" />
              <Skeleton className="h-72 rounded-[1.25rem]" />
            </div>
            <Skeleton className="h-72 rounded-[1.25rem]" />
          </div>
        </PagePanel>
      </div>
    )
  }
  if (beneficiary.isError) {
    return (
      <Card>
        <ErrorState error={beneficiary.error} title="We couldn't load this recipient" onRetry={() => void beneficiary.refetch()} />
        <p className="pb-6 text-center text-sm">
          <Link to={LIST} className="font-medium text-action-ink hover:underline">
            Back to beneficiaries
          </Link>
        </p>
      </Card>
    )
  }

  const b = beneficiary.data

  return (
    <>
      <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations', to: LIST }, { label: b.name }]} />

      <PagePanel>
        <DetailHeading
          name={b.name}
          back={{ to: LIST, label: 'Back to beneficiaries' }}
          badge={<StatusBadge status={b.status} />}
          actions={
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)} className="flex-1 sm:flex-none">
                <Pencil className="size-4" aria-hidden /> Edit
              </Button>
              <Button variant="ghost" aria-label={`Delete ${b.name}`} className="text-danger-ink hover:bg-danger-tint" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </>
          }
        />
        <KycNotice restricted="You cannot send money to this recipient until you are verified, and their rule will not run." />

        <div className={LAYOUT}>
          <div className={SIDE}>
            <div className="flex flex-col gap-4">
              <StatCard label="Total Allocated" value={b.totalAllocated === null ? '—' : formatKobo(b.totalAllocated)} hint="Cumulative salary split" />
              <LinkedRuleCard rule={b.rule} kind="beneficiary" destinationId={b.id} stacked />
            </div>
            <AccountCard recipient={b} />
          </div>

          <LedgerTray
            title="Transfer History"
            tools={
              <SearchBox
                label="Search transfers"
                placeholder="Search"
                className="sm:w-56"
                onSearch={(v) => {
                  setSearch(v)
                  setPage(1)
                }}
              />
            }
          >
            <LedgerTable
              query={history}
              onPageChange={setPage}
              onSelect={(item) => setOpenId(item.id)}
              caption="Transfer history"
              noun="transfers"
              emptyTitle={search ? 'No matching transfers' : 'No transfers yet'}
              emptyDescription={search ? 'Try a different search.' : 'Transfers to this recipient will appear here after your next split.'}
            />
          </LedgerTray>
        </div>
      </PagePanel>

      <TransactionDetailModal id={openId} onClose={() => setOpenId(null)} />
      <BeneficiaryFormModal open={editOpen} onOpenChange={setEditOpen} beneficiary={b} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this recipient?"
        description="They will be removed, and any split rule that sends money to them will stop working."
        confirmLabel="Delete recipient"
        onConfirm={async () => {
          await remove.mutateAsync(b.id)
          toast.success('Recipient deleted.')
          navigate(LIST, { replace: true })
        }}
      />
    </>
  )
}
