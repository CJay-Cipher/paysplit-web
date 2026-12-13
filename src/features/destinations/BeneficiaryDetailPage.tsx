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
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { ActivityList } from './ActivityList'
import { useBeneficiary, useBeneficiaryHistory, useDeleteBeneficiary } from './api'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { LinkedRuleCard } from './LinkedRuleCard'

export default function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const beneficiary = useBeneficiary(id)
  const remove = useDeleteBeneficiary()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const history = useBeneficiaryHistory(id, { page, search })
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (beneficiary.isPending) {
    return (
      <div role="status" aria-label="Loading recipient" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-40 sm:h-10 sm:w-64" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-20 rounded-[1.25rem] sm:h-28" />
          <Skeleton className="h-20 rounded-[1.25rem] sm:h-28" />
        </div>
        <Skeleton className="h-72 rounded-[1.5rem]" />
      </div>
    )
  }
  if (beneficiary.isError) {
    return (
      <Card>
        <ErrorState error={beneficiary.error} title="We couldn't load this recipient" onRetry={() => void beneficiary.refetch()} />
        <p className="pb-6 text-center text-sm">
          <Link to="/destinations?tab=beneficiaries" className="font-medium text-action-ink hover:underline">
            Back to beneficiaries
          </Link>
        </p>
      </Card>
    )
  }

  const b = beneficiary.data
  const details: [string, string][] = [
    ['Account name', b.name],
    ['Bank', b.bankName ?? '—'],
    ['Account number', b.accountNumber ?? '—'],
    ['Category', b.categoryName ?? '—'],
    ['Narration', b.narration ?? '—'],
    ['Added', b.createdAt ? formatDate(b.createdAt) : '—'],
  ]

  return (
    <>
      <PageHeader
        title={b.name}
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations', to: '/destinations?tab=beneficiaries' }, { label: b.name }]}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" aria-hidden /> Edit
            </Button>
            <Button variant="ghost" aria-label={`Delete ${b.name}`} className="text-danger-ink hover:bg-danger-tint" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-4 sm:gap-5">
        <KycNotice restricted="Transfers to this recipient are on hold until then. Their saved rule will not run." />
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <StatCard label="Total Allocated" value={b.totalAllocated === null ? '—' : formatKobo(b.totalAllocated)} />
          <StatCard label="Status" value={<StatusBadge status={b.status} />} hint={b.nextSplit ? `Next split ${formatDate(b.nextSplit)}` : undefined} />
        </div>

        <LinkedRuleCard rule={b.rule} kind="beneficiary" destinationId={b.id} />

        <Card className="p-3.5 sm:p-5">
          <h2 className="mb-3 text-[15px] font-semibold sm:text-base">Account details</h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-3 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[15px] font-semibold sm:text-lg">Transfer History</h2>
            <SearchBox
              label="Search transfers"
              placeholder="Search transfers"
              className="sm:w-64"
              onSearch={(v) => {
                setSearch(v)
                setPage(1)
              }}
            />
          </div>
          <ActivityList
            query={history}
            onPageChange={setPage}
            showSubtitle={false}
            emptyTitle={search ? 'No matching transfers' : 'No transfers yet'}
            emptyDescription={search ? 'Try a different search.' : 'Transfers to this recipient will appear here after your next split.'}
          />
        </Card>
      </div>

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
          navigate('/destinations?tab=beneficiaries', { replace: true })
        }}
      />
    </>
  )
}
