import { isKycApproved, kycStatusInfo } from '@/features/kyc/status'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, Copy } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useSalaryAccount, useIncome } from '@/features/dashboard/api'
import { IncomeForm } from '@/features/dashboard/IncomeForm'
import { useWallets } from '@/features/destinations/api'
import { useProfile } from './api'
import { ChangePasswordForm } from './ChangePasswordForm'
import { NotificationPreferences } from './NotificationPreferences'
import { PersonalDetailsForm } from './PersonalDetailsForm'
import { ProfileCard } from './ProfileCard'

function Section({ id, title, description, children, className }: { id: string; title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('scroll-mt-24', className)}>
      <Card className="p-4 sm:p-6">
        <h2 id={`${id}-title`} className="text-[15px] font-semibold text-ink sm:text-lg">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        <div className="mt-5">{children}</div>
      </Card>
    </section>
  )
}

function SalaryAccountSection() {
  const toast = useToast()
  const query = useSalaryAccount()
  const [copied, setCopied] = useState(false)
  if (query.isPending) return <Skeleton className="h-56 w-full rounded-[1rem] sm:h-28" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} className="py-6" />
  const a = query.data
  if (a.status !== 'active' || !a.accountNumber) {
    return (
      <div className="rounded-[1rem] bg-panel p-4 text-sm text-ink-soft">
        <p className="font-medium text-ink">Your salary account is not active yet.</p>
        <p className="mt-1">Finish identity verification and we will open it for you.</p>
        <Link to="/kyc" className="mt-3 inline-flex items-center gap-1 font-medium text-action-ink hover:underline">
          Go to verification <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    )
  }
  const accountNumber = a.accountNumber
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Select the number and copy it manually.")
    }
  }
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <div>
        <dt className="text-[13px] text-muted">Account name</dt>
        <dd className="mt-0.5 text-sm font-medium text-ink">{a.accountName ?? '-'}</dd>
      </div>
      <div>
        <dt className="text-[13px] text-muted">Bank</dt>
        <dd className="mt-0.5 text-sm font-medium text-ink">{a.bankName ?? '-'}</dd>
      </div>
      <div>
        <dt className="text-[13px] text-muted">Account number</dt>
        <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ink">
          <span className="tabular-nums tracking-wide">{accountNumber}</span>
          <button type="button" onClick={() => void copy()} aria-label="Copy account number" className="grid size-8 place-items-center rounded-full text-action-ink hover:bg-primary-50">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          </button>
        </dd>
      </div>
      <div>
        <dt className="text-[13px] text-muted">Balance</dt>
        <dd className="mt-0.5 text-sm font-medium tabular-nums text-ink">{formatKobo(a.balance)}</dd>
      </div>
    </dl>
  )
}

function IncomeSection() {
  const income = useIncome()
  if (income.isPending) return <Skeleton className="h-72 w-full rounded-[1rem] sm:h-56" />
  if (income.isError) return <ErrorState error={income.error} title="We couldn't load your salary details" onRetry={() => void income.refetch()} className="py-6" />
  return <IncomeForm key={income.data ? 'saved' : 'empty'} income={income.data} submitLabel={income.data ? 'Update salary details' : 'Save salary details'} />
}

function WalletsSection() {
  const wallets = useWallets()
  if (wallets.isPending) return <Skeleton className="h-40 w-full rounded-[1rem]" />
  if (wallets.isError) return <ErrorState error={wallets.error} onRetry={() => void wallets.refetch()} className="py-6" />
  if (wallets.data.length === 0) {
    return <EmptyState title="No wallets yet" description="Create a wallet to start saving on payday." className="py-8" action={<Link to="/destinations" className="text-sm font-medium text-action-ink hover:underline">Go to Destinations</Link>} />
  }
  return (
    <>
      <ul className="divide-y divide-line">
        {wallets.data.map((w) => (
          <li key={w.id}>
            <Link to={`/destinations/wallets/${w.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-action-ink">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{w.name}</span>
                <span className="block truncate text-[13px] text-muted">{w.categoryName ?? 'Uncategorised'}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums">{formatKobo(w.balance)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/destinations" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-action-ink hover:underline">
        Manage wallets <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </>
  )
}

export default function SettingsPage() {
  const profile = useProfile()
  const { hash } = useLocation()
  const ready = profile.isSuccess

  // Links like /settings#income and /settings#notifications scroll to their section once the page has content.
  useEffect(() => {
    if (!ready || !hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }, [ready, hash])

  return (
    <>
      <PageHeader title="Profile & Settings" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]} />
      {profile.isPending ? (
        <div role="status" aria-label="Loading settings" className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="flex flex-col items-center gap-3 self-start p-4 sm:p-6 lg:w-full">
            <Skeleton className="size-20 rounded-full sm:size-24" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-9 w-full" />
          </Card>
          <div className="flex flex-col gap-4 sm:gap-5">
            {[0, 1].map((i) => (
              <Card key={i} className="flex flex-col gap-4 p-4 sm:p-6">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-11 w-full rounded-control sm:h-12" />
                <Skeleton className="h-11 w-full rounded-control sm:h-12" />
                <Skeleton className="h-11 w-full rounded-control sm:h-12" />
              </Card>
            ))}
          </div>
        </div>
      ) : profile.isError ? (
        <Card>
          <ErrorState error={profile.error} title="We couldn't load your profile" onRetry={() => void profile.refetch()} />
        </Card>
      ) : (
        <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 sm:gap-5 lg:sticky lg:top-24">
            <ProfileCard profile={profile.data} />
            <Card className="p-4 sm:p-6">
              <h2 className="text-base font-semibold text-ink">Account</h2>
              <dl className="mt-3 divide-y divide-line text-sm">
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-muted">Account ID</dt>
                  <dd className="font-medium text-ink">{profile.data.accountId ?? '-'}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-muted">Identity</dt>
                  <dd>
                    <Badge tone={kycStatusInfo(profile.data.kycStatus).tone}>{kycStatusInfo(profile.data.kycStatus).state === 'approved' ? 'Verified' : kycStatusInfo(profile.data.kycStatus).label}</Badge>
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-muted">Password updated</dt>
                  <dd className="font-medium text-ink">{profile.data.passwordLastUpdated ? formatDate(profile.data.passwordLastUpdated) : '-'}</dd>
                </div>
              </dl>
              {!isKycApproved(profile.data.kycStatus) && (
                <Link to="/kyc" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-action-ink hover:underline">
                  Verify your identity <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              )}
            </Card>
          </div>
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            <Section id="personal" title="Personal details" description="How your name and contact details appear on PaySplit.">
              <PersonalDetailsForm profile={profile.data} />
            </Section>
            <Section id="salary-account" title="Salary account" description="Ask your employer to pay your salary into this account.">
              <SalaryAccountSection />
            </Section>
            <Section id="income" title="Salary income source" description="Every split rule is checked against this, so you can never allocate more than you earn.">
              <IncomeSection />
            </Section>
            <Section id="wallets" title="Wallets">
              <WalletsSection />
            </Section>
            <Section id="notifications" title="Notifications" description="Choose which events you want to hear about.">
              <NotificationPreferences />
            </Section>
            <Section id="security" title="Security" description="Use a strong password you do not use anywhere else.">
              <ChangePasswordForm />
            </Section>
          </div>
        </div>
      )}
    </>
  )
}
