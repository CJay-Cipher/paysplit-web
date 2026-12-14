import { useId, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DatePicker } from '@/components/ui/DatePicker'
import { SearchBox } from '@/components/ui/SearchBox'
import { Select } from '@/components/ui/Select'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { SplitRunsPanel } from '@/features/splits/SplitRunsPanel'
import { errorMessage } from '@/lib/api'
import { exportStatement, useTransactions, type TransactionParams } from './api'
import { ExportMenu } from './ExportMenu'
import { LedgerTable } from './LedgerTable'
import { statementQuery } from './statement'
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

export default function TransactionsPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'runs' ? 'runs' : 'transactions'
  const [type, setType] = useState<Type>('all')
  const [status, setStatus] = useState('all')
  const linked = params.get('search')
  const [search, setSearch] = useState(linked ?? '')
  const [seenLink, setSeenLink] = useState(linked)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersId = useId()

  // The header search can send a new term here while this page is already open.
  if (linked !== seenLink) {
    setSeenLink(linked)
    if (linked !== null) {
      setSearch(linked)
      setPage(1)
    }
  }

  const dateError = from && to && from > to ? '"From" must be on or before "To".' : null
  const filters = { type, status: status === 'all' ? undefined : status, search, from: from || undefined, to: to || undefined }
  const query = useTransactions({ ...filters, page, limit: 10, ...(dateError ? { from: undefined, to: undefined } : {}) })
  const filtered = type !== 'all' || status !== 'all' || search !== '' || from !== '' || to !== ''
  /** How many of the folded-away filters are on, so a closed panel never hides that rows are missing. */
  const extra = [status !== 'all', from !== '', to !== ''].filter(Boolean).length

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
        besideTitle
        actions={
          view === 'transactions' && (
            <ExportMenu onCsv={() => void exportCsv()} onPdf={() => navigate('/transactions/statement' + statementQuery(filters))} busy={exporting} disabled={Boolean(dateError)} />
          )
        }
      />
      <div className="mb-4 sm:mb-5">
        <Segmented
          fill
          label="Ledger view"
          value={view}
          onValueChange={(v) => setParams(v === 'runs' ? { view: 'runs' } : {}, { replace: true })}
          items={[
            { value: 'transactions', label: 'Transactions' },
            { value: 'runs', label: 'Split runs' },
          ]}
        />
      </div>

      <Card className="max-sm:p-0">
        {/* On phones the card keeps its round corners, so a white panel that ends it follows their curve and draws no line of its own. */}
        <div key={view} className="tab-enter pb-1.5 sm:rounded-[1.25rem] sm:border sm:border-line sm:bg-panel max-sm:[&>:last-child]:rounded-b-[calc(1.5rem-1px)] max-sm:[&>:last-child]:border-b-0">
          {view === 'runs' ? (
            <>
              <h2 className="px-3 py-3.5 text-[15px] font-semibold text-ink sm:px-4 sm:text-base">Split runs</h2>
              <SplitRunsPanel />
            </>
          ) : (
            <>
              <div className="flex flex-col gap-3 p-3 sm:px-4 xl:flex-row xl:items-center xl:justify-between">
                <h2 className="text-[15px] font-semibold text-ink sm:text-base">Transaction &amp; Splits History</h2>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 gap-2">
                    <SearchBox key={seenLink ?? ''} label="Search transactions" placeholder="Search" defaultValue={search} onSearch={reset(setSearch)} className="min-w-0 flex-1 sm:w-56 sm:flex-none" />
                    <button
                      type="button"
                      aria-expanded={filtersOpen}
                      aria-controls={filtersId}
                      onClick={() => setFiltersOpen((v) => !v)}
                      className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:border-gray-300 focus-visible:outline-2 focus-visible:outline-solid"
                    >
                      <SlidersHorizontal className="size-4" aria-hidden /> Filters
                      {extra > 0 && (
                        <span className="grid size-5 place-items-center rounded-full bg-action text-[11px] font-semibold text-white">
                          {extra}
                          <span className="sr-only"> on</span>
                        </span>
                      )}
                    </button>
                  </div>
                  <Segmented
                    fill
                    label="Transaction type"
                    value={type}
                    onValueChange={reset(setType)}
                    className="border border-line max-[359px]:[&>button]:px-1.5"
                    items={[
                      { value: 'all', label: 'All' },
                      { value: 'wallet', label: 'Wallet' },
                      { value: 'beneficiary', label: 'Beneficiary' },
                      { value: 'salary', label: 'Salary' },
                    ]}
                  />
                </div>
              </div>

              <div id={filtersId}>
                {filtersOpen && (
                  <div className="tab-enter flex flex-col gap-3 px-3 pb-3 sm:flex-row sm:flex-wrap sm:items-end sm:px-4">
                    <div className="sm:w-44">
                      <Select size="sm" aria-label="Status" value={status} onValueChange={reset(setStatus)} options={STATUS_OPTIONS} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:contents">
                      <div className="flex flex-col gap-1 text-[13px] text-muted sm:w-44">
                        <span aria-hidden>From</span>
                        <DatePicker size="sm" label="From" value={from} max={to || undefined} rangeFrom={from} rangeTo={to} onChange={reset(setFrom)} />
                      </div>
                      <div className="flex flex-col gap-1 text-[13px] text-muted sm:w-44">
                        <span aria-hidden>To</span>
                        <DatePicker size="sm" label="To" value={to} min={from || undefined} rangeFrom={from} rangeTo={to} onChange={reset(setTo)} />
                      </div>
                    </div>
                    {(extra > 0 || type !== 'all') && (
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
                )}
              </div>
              {dateError && (
                <p role="alert" className="px-3 pb-3 text-[13px] text-danger-ink sm:px-4">
                  {dateError}
                </p>
              )}

              <LedgerTable
                query={query}
                onPageChange={setPage}
                onSelect={(item) => setOpenId(item.id)}
                emptyTitle={filtered ? 'No matching transactions' : 'No transactions yet'}
                emptyDescription={filtered ? 'Try a different filter or date range.' : 'Salary credits, splits and transfers will appear here.'}
              />
            </>
          )}
        </div>
      </Card>
      <TransactionDetailModal id={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
