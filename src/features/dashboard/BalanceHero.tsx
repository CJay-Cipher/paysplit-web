import { useState } from 'react'
import { Eye, EyeOff, FlaskConical, Landmark, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Feedback'
import { ENABLE_DEMO } from '@/lib/env'
import { formatKobo } from '@/lib/money'
import type { SalaryAccount } from './types'
import type { UseQueryResult } from '@tanstack/react-query'

const STORAGE_KEY = 'paysplit.hideBalance'

function readHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

interface BalanceHeroProps {
  query: UseQueryResult<SalaryAccount>
  onAccountDetails: () => void
  onRunSplit: () => void
  onSimulate: () => void
}

/** The one big number on the page: money waiting in the salary account. */
export function BalanceHero({ query, onAccountDetails, onRunSplit, onSimulate }: BalanceHeroProps) {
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
    <section
      aria-label="Salary account balance"
      className="relative isolate overflow-hidden rounded-[1.5rem] p-5 text-white shadow-[0_24px_48px_-24px_rgb(10_30_60/0.7)] ring-1 ring-inset ring-white/10 sm:rounded-card sm:p-8"
      style={{
        background:
          'radial-gradient(90% 120% at 100% 0%, rgb(51 167 245 / 0.46) 0%, rgb(51 167 245 / 0) 58%), radial-gradient(60% 90% at 0% 110%, rgb(139 61 245 / 0.26) 0%, rgb(139 61 245 / 0) 62%), linear-gradient(135deg, #04060a 0%, #0e1218 100%)',
      }}
    >
      <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -right-16 -top-20 -z-10 size-[340px] text-white opacity-[0.07] sm:size-[420px]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="200" cy="200" r="60" />
        <circle cx="200" cy="200" r="110" />
        <circle cx="200" cy="200" r="160" />
        <circle cx="200" cy="200" r="210" />
      </svg>
      <div className="flex items-center gap-2 text-sm text-white/75">
        <Landmark className="size-4" aria-hidden />
        <h2 className="font-medium">Salary Account Balance</h2>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={hidden}
          aria-label={hidden ? 'Show balance' : 'Hide balance'}
          className="ml-1 grid size-8 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          {hidden ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
        </button>
      </div>

      {query.isPending ? (
        <div role="status" aria-label="Loading balance" className="mt-3 space-y-3">
          <Skeleton className="h-12 w-60 bg-white/15" />
          <Skeleton className="h-4 w-44 bg-white/15" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="mt-3">
          <p className="text-lg font-medium">We couldn't load your balance.</p>
          <Button variant="onDark" size="sm" className="mt-3" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <p className="relative mt-2 font-display text-[40px] font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-[56px]" aria-live="polite">
            {hidden ? (
              <>
                <span aria-hidden>₦ ••••••</span>
                <span className="sr-only">Balance hidden</span>
              </>
            ) : (
              formatKobo(account?.balance ?? 0)
            )}
          </p>
          <p className="mt-2 text-sm text-white/75">{subtitle}</p>
        </>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button variant="light" onClick={onRunSplit} className="w-full sm:w-auto">
          <Play className="size-4" aria-hidden /> Run split now
        </Button>
        <Button variant="onDark" onClick={onAccountDetails} className="w-full sm:w-auto">
          Account details
        </Button>
        {ENABLE_DEMO && (
          <Button variant="onDark" onClick={onSimulate} className="w-full border-dashed sm:w-auto">
            <FlaskConical className="size-4" aria-hidden /> Simulate salary credit
          </Button>
        )}
      </div>
    </section>
  )
}
