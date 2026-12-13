import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Logo } from '@/components/ui/Logo'
import { formatDate, formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useAuth } from '@/features/auth/auth-context'
import { STATEMENT_MAX_ROWS, useStatementRows, type TransactionParams } from './api'
import { statementTotals } from './statement'

const TYPES = ['wallet', 'beneficiary', 'salary']

/** Print-friendly account statement. The API only has a CSV export, so "Print or save PDF" uses the browser's own dialog. */
export default function StatementPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const type = params.get('type') ?? ''
  const filters: Omit<TransactionParams, 'page' | 'limit'> = {
    type: TYPES.includes(type) ? (type as TransactionParams['type']) : undefined,
    status: params.get('status') ?? undefined,
    search: params.get('search') ?? undefined,
    from: params.get('from') ?? undefined,
    to: params.get('to') ?? undefined,
  }
  const query = useStatementRows(filters)
  const rows = query.data?.items ?? []
  const totals = statementTotals(rows)
  const period = filters.from || filters.to ? `${filters.from ? formatDate(filters.from) : 'Start'} to ${filters.to ? formatDate(filters.to) : 'today'}` : 'All time'
  const truncated = Boolean(query.data && query.data.total > STATEMENT_MAX_ROWS)

  return (
    <div className="min-h-dvh bg-page px-4 py-6 sm:py-10 print:bg-white print:p-0">
      <nav aria-label="Statement actions" className="mx-auto mb-5 flex max-w-[900px] items-center justify-between gap-3 print:hidden">
        <Link to="/transactions" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-action-ink hover:bg-primary-50">
          <ArrowLeft className="size-4" aria-hidden /> Transactions
        </Link>
        <Button onClick={() => window.print()} disabled={!query.data}>
          <Printer className="size-4" aria-hidden /> Print or save PDF
        </Button>
      </nav>

      <main id="main" className="mx-auto max-w-[900px] rounded-[1.25rem] border border-line bg-surface p-5 shadow-card sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5 print:border-gray-300">
          <Logo />
          <div className="text-right">
            <h1 className="text-base font-semibold text-ink">Account statement</h1>
            <p className="text-[13px] text-muted print:text-gray-700">Period: {period}</p>
            <p className="text-[13px] text-muted print:text-gray-700">Prepared {formatDateTime(new Date())}</p>
          </div>
        </header>
        <p className="mt-4 text-sm text-ink-soft print:text-gray-800">{user ? `${user.firstName} ${user.lastName}` : 'Account holder'}</p>

        {query.isPending ? (
          <div role="status" aria-label="Loading statement" className="mt-6 flex flex-col gap-3">
            <Skeleton className="h-28 w-full rounded-[1rem] sm:h-20" />
            <Skeleton className="h-64 w-full rounded-[1rem]" />
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} title="We couldn't load this statement" onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="No transactions in this period" description="Change the dates or filters on the Transactions page and open the statement again." />
        ) : (
          <>
            <dl className="mt-5 grid grid-cols-2 gap-3 rounded-[1rem] bg-panel p-4 text-sm print:border print:border-gray-300 print:bg-white sm:grid-cols-4">
              <div>
                <dt className="text-muted print:text-gray-700">Money in</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-success-ink print:text-black">{formatKobo(totals.moneyIn)}</dd>
              </div>
              <div>
                <dt className="text-muted print:text-gray-700">Money out</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink">{formatKobo(totals.moneyOut)}</dd>
              </div>
              <div>
                <dt className="text-muted print:text-gray-700">Successful</dt>
                <dd className="mt-0.5 font-semibold text-ink">{totals.counted}</dd>
              </div>
              <div>
                <dt className="text-muted print:text-gray-700">Other statuses</dt>
                <dd className="mt-0.5 font-semibold text-ink">{totals.notCounted}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[13px] text-muted print:text-gray-700">Totals count successful transactions only. Pending, failed and reversed ones are listed below but not added up.</p>
            {truncated && (
              <p role="status" className="mt-2 text-[13px] text-warning-ink print:text-black">
                Showing the latest {STATEMENT_MAX_ROWS.toLocaleString('en-NG')} of {query.data.total.toLocaleString('en-NG')} transactions. Narrow the dates for a complete statement.
              </p>
            )}

            <table className="mt-5 w-full text-left text-[13px]">
              <caption className="sr-only">Transactions in this statement</caption>
              <thead>
                <tr className="border-b border-line text-muted print:border-gray-400 print:text-gray-700">
                  <th scope="col" className="py-2 pr-3 font-medium">Date</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Description</th>
                  <th scope="col" className="hidden py-2 pr-3 font-medium sm:table-cell print:table-cell">Reference</th>
                  <th scope="col" className="hidden py-2 pr-3 font-medium sm:table-cell print:table-cell">Status</th>
                  <th scope="col" className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="break-inside-avoid border-b border-line/70 align-top print:border-gray-200">
                    <td className="whitespace-nowrap py-2 pr-3 text-muted print:text-gray-800">{formatDate(t.createdAt)}</td>
                    <td className="py-2 pr-3 text-ink">
                      {t.title}
                      {t.subtitle && t.subtitle !== t.title && <span className="block text-muted print:text-gray-700">{t.subtitle}</span>}
                      {/* On a phone the status sits here, so the table has room to breathe. */}
                      <span className="mt-1 block sm:hidden print:hidden">
                        <StatusBadge status={t.status} />
                      </span>
                    </td>
                    <td className="hidden break-all py-2 pr-3 text-muted sm:table-cell print:table-cell print:text-gray-800">{t.reference ?? '-'}</td>
                    <td className="hidden py-2 pr-3 sm:table-cell print:table-cell">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="whitespace-nowrap py-2 text-right font-medium tabular-nums text-ink">
                      {t.direction === 'out' ? '-' : '+'}
                      {formatKobo(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer className="mt-6 border-t border-line pt-4 text-[13px] leading-5 text-muted print:border-gray-300 print:text-gray-700">
              This statement is generated by PaySplit from your transaction records.
            </footer>
          </>
        )}
      </main>
    </div>
  )
}
