import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useAdminVerification } from './api'
import type { Verification } from './types'

/** A grey tray with a heading over a white sheet, as the other admin lists sit. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.25rem] border border-line bg-panel p-1.5">
      <h2 className="px-2.5 py-2 text-[15px] font-semibold text-ink sm:text-base">{title}</h2>
      <div className="rounded-2xl border border-line bg-surface px-4 py-1.5">{children}</div>
    </section>
  )
}

function Facts({ rows, empty }: { rows: [string, string | null][]; empty?: string }) {
  const known = rows.filter(([, value]) => value)
  if (known.length === 0) return empty ? <p className="py-3 text-sm text-muted">{empty}</p> : null
  return (
    <dl>
      {known.map(([label, value]) => (
        <div key={label} className="py-2.5">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function AccountNumber({ value }: { value: string }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Select the number and copy it manually.")
    }
  }
  return (
    <div className="flex items-start justify-between gap-3 pt-2.5">
      <div className="min-w-0">
        <p className="text-xs text-muted">Account number</p>
        <p className="mt-0.5 break-all font-display text-2xl font-bold tracking-tight tabular-nums text-ink sm:text-[28px]">{value}</p>
      </div>
      {/* A masked number is no use on the clipboard. */}
      {/^\d+$/.test(value) && (
        <button type="button" onClick={() => void copy()} aria-label="Copy account number" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-primary-50 hover:text-action-ink">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        </button>
      )}
    </div>
  )
}

function Checklist({ checks }: { checks: Verification['checks'] }) {
  if (checks.length === 0) return <p className="py-3 text-sm text-muted">No verification steps recorded yet.</p>
  return (
    <ul className="divide-y divide-line">
      {checks.map((check) => (
        <li key={check.label} className="flex items-start justify-between gap-3 py-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium text-ink">{check.label}</p>
            {check.submittedAt && <p className="text-xs text-muted">Submitted: {formatDate(check.submittedAt)}</p>}
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <StatusBadge status={check.status} />
            {check.reviewedBy && <p className="text-xs text-muted">By {check.reviewedBy}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function UserProfileTab({ userId }: { userId: string }) {
  const query = useAdminVerification(userId)
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading profile" className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Skeleton className="h-64 rounded-[1.25rem]" />
        <Skeleton className="h-40 rounded-[1.25rem]" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="rounded-[1.25rem] border border-line bg-surface">
        <ErrorState error={query.error} title="We couldn't load the profile" onRetry={() => void query.refetch()} />
      </div>
    )
  }
  const v = query.data
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="flex flex-col gap-3">
        <Block title="Account Details">
          {v.accountNumber && <AccountNumber value={v.accountNumber} />}
          <Facts
            rows={[
              ['Account name', v.accountName],
              ['Bank name', v.bankName],
            ]}
            empty={v.accountNumber ? undefined : 'No salary account yet.'}
          />
        </Block>
        <Block title="Other Details">
          <Facts
            rows={[
              ['Salary amount', v.salaryAmount === null ? null : formatKobo(v.salaryAmount)],
              ['Phone number', v.phone],
              ['Government ID / BVN / NIN', v.idNumber],
            ]}
            empty="Nothing recorded yet."
          />
        </Block>
      </div>
      <Block title="KYC Verification Checklist">
        <Checklist checks={v.checks} />
      </Block>
    </div>
  )
}
