import { useState } from 'react'
import { Eye, EyeOff, FlaskConical, Play } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Feedback'
import { ENABLE_DEMO } from '@/lib/env'
import { formatKobo } from '@/lib/money'
import type { SalaryAccount } from './types'

const STORAGE_KEY = 'paysplit.hideBalance'

function readHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

interface BalanceSummaryProps {
  query: UseQueryResult<SalaryAccount>
  onAccountDetails: () => void
  onRunSplit: () => void
  onSimulate: () => void
}

/** The one big number on the page: money waiting in the salary account. Plain, beside the stat cards. */
export function BalanceSummary({ query, onAccountDetails, onRunSplit, onSimulate }: BalanceSummaryProps) {
  const [hidden, setHidden] = useState(readHidden)
  const toggle = () => {
    const next = !hidden
    setHidden(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
  }

  const account = query.data
  const active = account?.status === 'active'
  const subtitle = !account
    ? ''
    : active
      ? [account.bankName, account.maskedAccountNumber ?? account.accountNumber].filter(Boolean).join(' · ')
      : account.status === 'pending'
        ? 'Your salary account is being set up'
        : 'Salary account not active yet'

  return (
    <section aria-label="Salary account balance" className="flex min-w-0 flex-col justify-center py-1">
      <h2 className="text-[13px] font-medium text-muted sm:text-sm">Salary Account Balance</h2>

      {query.isPending ? (
        <div role="status" aria-label="Loading balance" className="mt-2 space-y-2">
          <Skeleton className="h-9 w-44 sm:h-11 sm:w-52" />
          <Skeleton className="h-4 w-40" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="mt-2">
          <p className="text-base font-medium text-ink">We couldn't load your balance.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap items-center gap-x-2">
          <p className="font-display text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[36px] xl:text-[42px]" aria-live="polite">
            {hidden ? (
              <>
                <span aria-hidden>₦ ••••••</span>
                <span className="sr-only">Balance hidden</span>
              </>
            ) : (
              formatKobo(account?.balance ?? 0)
            )}
          </p>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={hidden}
            aria-label={hidden ? 'Show balance' : 'Hide balance'}
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-gray-50 hover:text-ink"
          >
            {hidden ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </div>
      )}

      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
        {subtitle && <span>{subtitle}</span>}
        <button type="button" onClick={onAccountDetails} className="font-medium text-action-ink underline-offset-2 hover:underline">
          View account details
        </button>
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="soft" onClick={onRunSplit}>
          <Play className="size-3.5" aria-hidden /> Run split now
        </Button>
        {ENABLE_DEMO && (
          <Button size="sm" variant="outline" onClick={onSimulate} className="border-dashed">
            <FlaskConical className="size-3.5" aria-hidden /> Simulate salary credit
          </Button>
        )}
      </div>
    </section>
  )
}
