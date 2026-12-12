import { useState } from 'react'
import { Download } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SearchBox } from '@/components/ui/SearchBox'
import { Select } from '@/components/ui/Select'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { ActivityList } from '@/features/destinations/ActivityList'
import { SplitRunsPanel } from '@/features/splits/SplitRunsPanel'
import { exportStatement, useTransactions, type TransactionParams } from './api'
import { TransactionDetailModal } from './TransactionDetailModal'

type View = 'transactions' | 'runs'
type Type = NonNullable<TransactionParams['type']>

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'success', label: 'Success' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'reversed', label: 'Reversed' },
]

const dateInput =
  'h-10 rounded-control border border-line bg-surface px-3 text-sm text-ink outline-none hover:border-gray-300 focus:border-primary-600 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary-700'

export default function TransactionsPage() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'runs' ? 'runs' : 'transactions'
  const [type, setType] = useState<Type>('all')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const dateError = from && to && from > to ? '"From" must be on or before "To".' : null
  const filters = { type, status: status === 'all' ? undefined : status, search, from: from || undefined, to: to || undefined }
  const query = useTransactions({ ...filters, page, limit: 10, ...(dateError ? { from: undefined, to: undefined } : {}) })
  const filtered = type !== 'all' || status !== 'all' || search !== '' || from !== '' || to !== ''

  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setPage(1)
  }

  const exportCsv = async () => {
    if (dateError) return
    setExporting(true)
    try {
      await exportStatement(filters)
      toast.success('Statement downloaded.')
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't export your statement."))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Transactions' }]}
        actions={
          view === 'transactions' && (
            <Button variant="outline" onClick={() => void exportCsv()} loading={exporting} disabled={Boolean(dateError)} className="w-full sm:w-auto">
              <Download className="size-4" aria-hidden /> Export Statement CSV
            </Button>
          )
        }
      />
      <div className="mb-5">
        <Segmented
          label="Ledger view"
          value={view}
          onValueChange={(v) => setParams(v === 'runs' ? { view: 'runs' } : {}, { replace: true })}
          items={[
            { value: 'transactions', label: 'Transactions' },
            { value: 'runs', label: 'Split runs' },
          ]}
        />
      </div>

      <Card className="p-3.5 sm:p-6">
        {view === 'runs' ? (
          <SplitRunsPanel />
        ) : (
          <>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <Segmented
                  label="Transaction type"
                  value={type}
                  onValueChange={reset(setType)}
                  items={[
                    { value: 'all', label: 'All' },
                    { value: 'wallet', label: 'Wallet' },
                    { value: 'beneficiary', label: 'Beneficiary' },
                    { value: 'salary', label: 'Salary' },
                  ]}
                  className="max-w-full overflow-x-auto"
                />
                <SearchBox label="Search transactions" placeholder="Search by name or reference" onSearch={reset(setSearch)} className="lg:w-72" />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="sm:w-44">
                  <Select aria-label="Status" value={status} onValueChange={reset(setStatus)} options={STATUS_OPTIONS} />
                </div>
                <label className="flex flex-col gap-1 text-[13px] text-muted">
                  From
                  <input type="date" value={from} max={to || undefined} onChange={(e) => reset(setFrom)(e.target.value)} className={dateInput} />
                </label>
                <label className="flex flex-col gap-1 text-[13px] text-muted">
                  To
                  <input type="date" value={to} min={from || undefined} onChange={(e) => reset(setTo)(e.target.value)} className={dateInput} />
                </label>
                {filtered && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setType('all')
                      setStatus('all')
                      setFrom('')
                      setTo('')
                      setPage(1)
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
              {dateError && (
                <p role="alert" className="text-[13px] text-danger-ink">
                  {dateError}
                </p>
              )}
            </div>
            <div className="mt-3">
              <ActivityList
                query={query}
                onPageChange={setPage}
                onSelect={(item) => setOpenId(item.id)}
                noun="transactions"
                emptyTitle={filtered ? 'No matching transactions' : 'No transactions yet'}
                emptyDescription={filtered ? 'Try a different filter or date range.' : 'Salary credits, splits and transfers will appear here.'}
              />
            </div>
          </>
        )}
      </Card>
      <TransactionDetailModal id={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
