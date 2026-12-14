import { useId, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/DatePicker'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { Select } from '@/components/ui/Select'
import { useSalaryPayments } from './api'
import { PaymentDetailModal } from './PaymentDetailModal'
import { PaymentsTable } from './PaymentsTable'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'success', label: 'Success' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'reversed', label: 'Reversed' },
]

/** Every salary paid into a PaySplit account, searchable by person, status and date. */
export default function SalaryPaymentsPage() {
  const [params, setParams] = useSearchParams()
  const userId = params.get('userId') ?? undefined
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersId = useId()

  const dateError = from && to && from > to ? '"From" must be on or before "To".' : null
  const query = useSalaryPayments({
    page,
    search,
    userId,
    status: status === 'all' ? undefined : status,
    from: dateError ? undefined : from || undefined,
    to: dateError ? undefined : to || undefined,
  })
  const extra = [status !== 'all', from !== '', to !== ''].filter(Boolean).length
  const filtered = extra > 0 || search !== '' || Boolean(userId)

  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setPage(1)
  }

  return (
    <>
      <PageHeader title="Salary payments" crumbs={[{ label: 'Overview', to: '/admin/overview' }, { label: 'Salary payments' }]} />
      <PagePanel>
        <LedgerTray
          title="Payment ledger"
          tools={
            <div className="flex min-w-0 gap-2">
              <SearchBox label="Search salary payments" placeholder="Search payments" onSearch={reset(setSearch)} className="min-w-0 flex-1 sm:w-72 sm:flex-none" />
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
          }
        >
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
                {extra > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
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
          {userId && (
            <div className="px-3 pb-3 sm:px-4">
              <button
                type="button"
                onClick={() => {
                  setParams({}, { replace: true })
                  setPage(1)
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary-50 px-3 text-[13px] font-medium text-action-ink hover:bg-primary-100"
              >
                One user only <X className="size-3.5" aria-hidden />
                <span className="sr-only">, show everyone</span>
              </button>
            </div>
          )}
          <PaymentsTable query={query} dated filtered={filtered} onSelect={(p) => setOpen(p.reference)} />
          {query.data && query.data.items.length > 0 && (
            <div className="px-2 pb-1">
              <Pagination info={query.data.pagination} onPageChange={setPage} noun="payments" />
            </div>
          )}
        </LedgerTray>
      </PagePanel>
      <PaymentDetailModal reference={open} onClose={() => setOpen(null)} />
    </>
  )
}
