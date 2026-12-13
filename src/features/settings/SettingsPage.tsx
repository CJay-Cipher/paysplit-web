import { isKycApproved, kycStatusInfo } from '@/features/kyc/status'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Bell, Check, ChevronRight, Copy, Hash, IdCard, KeyRound, Landmark, Lock, PiggyBank, ShieldCheck, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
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

const PANEL = 'rounded-[1.5rem] border border-line bg-surface shadow-card'

/** The strip at the top of a panel: an icon, the heading and a line about it. */
function PanelHeader({ icon: Icon, titleId, title, description }: { icon: LucideIcon; titleId?: string; title: string; description?: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-50 text-action-ink sm:size-10">
        <Icon className="size-[18px] sm:size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={titleId} className="text-[15px] font-semibold text-ink sm:text-base">
          {title}
        </h2>
        {description && <p className="text-xs leading-[18px] text-muted sm:text-[13px]">{description}</p>}
      </div>
    </div>
  )
}

function Section({ id, icon, title, description, children }: { id: string; icon: LucideIcon; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-24 ${PANEL}`}>
      <PanelHeader icon={icon} titleId={`${id}-title`} title={title} description={description} />
      <div className="px-4 py-4 sm:px-6 sm:py-5">{children}</div>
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
    <dl className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 to-surface p-4 sm:grid-cols-3 sm:p-5">
      <div className="col-span-full border-b border-primary-100 pb-3">
        <dt className="text-xs text-muted">Account number</dt>
        <dd className="flex items-center justify-between gap-3">
          <span className="font-display text-2xl font-bold tabular-nums tracking-wide text-ink">{accountNumber}</span>
          <Button variant="outline" size="sm" onClick={() => void copy()} aria-label="Copy account number">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} Copy
          </Button>
        </dd>
      </div>
      {[
        ['Bank', a.bankName ?? '-'],
        ['Account name', a.accountName ?? '-'],
        ['Balance', formatKobo(a.balance)],
      ].map(([label, value]) => (
        <div key={label} className="min-w-0 last:max-sm:col-span-2">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-0.5 break-words text-sm font-semibold tabular-nums text-ink">{value}</dd>
        </div>
      ))}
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
      <ul className="flex flex-col gap-2">
        {wallets.data.map((w) => (
          <li key={w.id}>
            <Link to={`/destinations/wallets/${w.id}`} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition-colors hover:border-primary-200 hover:bg-primary-50/60">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gray-50 text-ink-soft">
                <PiggyBank className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{w.name}</span>
                <span className="block truncate text-[13px] text-muted">{w.categoryName ?? 'Uncategorised'}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-ink">{formatKobo(w.balance)}</span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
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

/** The page's own shape while the profile loads. */
function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading settings" className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div className="flex flex-col gap-4 sm:gap-5">
        <div className={`overflow-hidden ${PANEL}`}>
          <div className="flex items-center gap-4 p-4 sm:p-5">
            <Skeleton className="size-[72px] shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3.5 w-44 max-w-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-line bg-panel px-4 py-3 sm:px-5">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        </div>
        <div className={`flex flex-col gap-4 p-4 sm:p-6 ${PANEL}`}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
        {[0, 1].map((panel) => (
          <div key={panel} className={PANEL}>
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
              <Skeleton className="size-9 shrink-0 rounded-xl sm:size-10" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-60 max-w-full" />
              </div>
            </div>
            <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-6 sm:py-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-11 w-full rounded-control sm:h-12" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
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
        <SettingsSkeleton />
      ) : profile.isError ? (
        <Card>
          <ErrorState error={profile.error} title="We couldn't load your profile" onRetry={() => void profile.refetch()} />
        </Card>
      ) : (
        <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 sm:gap-5 lg:sticky lg:top-24">
            <ProfileCard profile={profile.data} />
            <div className={PANEL}>
              <PanelHeader icon={ShieldCheck} title="Account" />
              <dl className="divide-y divide-line px-4 text-sm sm:px-6">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex items-center gap-2 text-muted">
                    <Hash className="size-4" aria-hidden /> Account ID
                  </dt>
                  <dd className="font-medium text-ink">{profile.data.accountId ?? '-'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex items-center gap-2 text-muted">
                    <IdCard className="size-4" aria-hidden /> Identity
                  </dt>
                  <dd>
                    <Badge tone={kycStatusInfo(profile.data.kycStatus).tone}>{kycStatusInfo(profile.data.kycStatus).state === 'approved' ? 'Verified' : kycStatusInfo(profile.data.kycStatus).label}</Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex items-center gap-2 text-muted">
                    <KeyRound className="size-4" aria-hidden /> Password updated
                  </dt>
                  <dd className="font-medium text-ink">{profile.data.passwordLastUpdated ? formatDate(profile.data.passwordLastUpdated) : '-'}</dd>
                </div>
              </dl>
              {!isKycApproved(profile.data.kycStatus) && (
                <div className="px-4 pb-4 sm:px-6 sm:pb-5">
                  <Link to="/kyc" className="flex items-center justify-center gap-2 rounded-xl bg-primary-50 px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors hover:bg-primary-100">
                    Verify your identity <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            <Section id="personal" icon={UserRound} title="Personal details" description="How your name and contact details appear on PaySplit.">
              <PersonalDetailsForm profile={profile.data} />
            </Section>
            <Section id="salary-account" icon={Landmark} title="Salary account" description="Ask your employer to pay your salary into this account.">
              <SalaryAccountSection />
            </Section>
            <Section id="income" icon={Wallet} title="Salary income source" description="Every split rule is checked against this, so you can never allocate more than you earn.">
              <IncomeSection />
            </Section>
            <Section id="wallets" icon={PiggyBank} title="Wallets">
              <WalletsSection />
            </Section>
            <Section id="notifications" icon={Bell} title="Notifications" description="Choose which events you want to hear about.">
              <NotificationPreferences />
            </Section>
            <Section id="security" icon={Lock} title="Security" description="Use a strong password you do not use anywhere else.">
              <ChangePasswordForm />
            </Section>
          </div>
        </div>
      )}
    </>
  )
}
