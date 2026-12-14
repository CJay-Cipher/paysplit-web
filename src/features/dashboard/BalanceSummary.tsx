import { useState } from 'react'
import { Check, Copy, Eye, EyeOff, FlaskConical, Play } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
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

/** The one big number on the page: money waiting in the salary account, on a card of its own. */
export function BalanceSummary({ query, onAccountDetails, onRunSplit, onSimulate }: BalanceSummaryProps) {
  const toast = useToast()
  const [hidden, setHidden] = useState(readHidden)
  const [copied, setCopied] = useState(false)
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
  // Only a full number is worth copying: a copy of stars is no use to anyone.
  const fullNumber = active && /^\d+$/.test(account?.accountNumber ?? '') ? (account?.accountNumber ?? null) : null

  const copy = async () => {
    if (!fullNumber) return
    try {
      await navigator.clipboard.writeText(fullNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Open account details and copy it there.")
    }
  }

  return (
    <section
      aria-label="Salary account balance"
      className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-[1.25rem] border border-primary-100 bg-gradient-to-br from-primary-50 via-surface to-surface p-4 shadow-[0_14px_32px_-24px_rgb(16_40_80/0.5)] sm:p-5 lg:p-4"
    >
      <div aria-hidden className="absolute -right-16 -top-24 -z-10 size-56 rounded-full bg-[#33A7F5]/15 blur-3xl" />

      <div className="flex min-h-7 items-center justify-between gap-2">
        <h2 className="text-[13px] font-medium text-muted sm:text-sm">Salary Account Balance</h2>
        {ENABLE_DEMO && (
          <button
            type="button"
            onClick={onSimulate}
            aria-label="Simulate salary credit"
            title="Simulate salary credit"
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-primary-300 bg-surface/70 px-2.5 text-xs font-medium text-action-ink hover:bg-primary-50"
          >
            <FlaskConical className="size-3.5" aria-hidden />
            <span>
              Simulate<span className="max-[359px]:hidden lg:max-xl:hidden"> salary</span>
            </span>
          </button>
        )}
      </div>

      {/* one column on phones and in the narrow desktop column; side by side on tablets */}
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4 lg:flex-col lg:items-stretch lg:gap-3">
        <div className="min-w-0">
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
            <>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5">
                <p className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px] lg:text-[32px] xl:text-[40px]" aria-live="polite">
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
                  className="grid size-9 place-items-center rounded-full text-muted hover:bg-primary-100/60 hover:text-ink"
                >
                  {hidden ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                </button>
              </div>
              <div className="flex min-h-8 items-center gap-1 text-[13px] text-muted">
                <p className="min-w-0 break-words">{subtitle}</p>
                {fullNumber && (
                  <button type="button" onClick={() => void copy()} aria-label="Copy account number" className="grid size-8 shrink-0 place-items-center rounded-full text-action-ink hover:bg-primary-100/60">
                    {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-2 sm:shrink-0 lg:mt-auto">
          <Button size="sm" onClick={onRunSplit} className="flex-1 whitespace-nowrap max-[359px]:px-2 sm:flex-none lg:flex-1">
            <Play className="size-3.5" aria-hidden /> Run split now
          </Button>
          <Button size="sm" variant="outline" onClick={onAccountDetails} className="flex-1 whitespace-nowrap max-[359px]:px-2 sm:flex-none lg:flex-1">
            Account details
          </Button>
        </div>
      </div>
    </section>
  )
}
