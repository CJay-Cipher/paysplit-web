import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, IdCard, Lock, ScanFace, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { ErrorState, FormError, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { PageHeader } from '@/components/layout/PageHeader'
import { ME_KEY } from '@/features/auth/auth-context'
import { ApiError, errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { KYC_KEY, kycApi } from './api'
import { AttemptsNote } from './AttemptsNote'
import { isValidPhone, nationalNumber, phoneExample, useCountries, type Country } from './countries'
import { IdentityStep } from './IdentityStep'
import { Liveness } from './Liveness'
import { SecureShield, type ShieldMark } from './SecureShield'
import { failureText, isKycApproved, isLater, kycState, kycStatusInfo } from './status'
import { StepShell } from './StepShell'

type StepId = 'profile' | 'identity' | 'liveness'
// `short` is the title on phones, where three full titles would each break over two lines.
const steps: { id: StepId; title: string; short: string; body: string; icon: LucideIcon }[] = [
  { id: 'profile', title: 'Profile Basics', short: 'Profile', body: 'Country and phone number', icon: UserRound },
  { id: 'identity', title: 'Identity Verification', short: 'Identity', body: 'Your ID', icon: IdCard },
  { id: 'liveness', title: 'Biometrics Liveness', short: 'Selfie', body: 'A quick selfie', icon: ScanFace },
]

const LAYOUT = 'mx-auto grid w-full max-w-[600px] gap-4 sm:gap-5 lg:max-w-[980px] lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-7'

// A white card with a solid shield and one bar per check: it looks official without competing with the form.
const statusLooks: Record<ReturnType<typeof kycStatusInfo>['tone'], { ink: string; tint: string; mark: ShieldMark }> = {
  neutral: { ink: 'text-ink-soft', tint: 'bg-gray-50', mark: 'lock' },
  info: { ink: 'text-action-ink', tint: 'bg-primary-50', mark: 'lock' },
  warning: { ink: 'text-warning-ink', tint: 'bg-warning-tint', mark: 'alert' },
  success: { ink: 'text-success-ink', tint: 'bg-success-tint', mark: 'check' },
  danger: { ink: 'text-danger-ink', tint: 'bg-danger-tint', mark: 'alert' },
}

export default function KycPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  // Checked again when you come back to the tab, so a limit that has reset shows without a reload.
  const status = useQuery({ queryKey: KYC_KEY, queryFn: kycApi.status, refetchOnWindowFocus: true })
  const [chosen, setActive] = useState<StepId | null>(null)
  const [approved, setApproved] = useState(false)
  const countries = useCountries()
  // Remembered as well as read back, in case the status does not repeat it.
  const [savedCountry, setSavedCountry] = useState<string | null>(null)

  const done = useMemo(() => {
    const s = status.data?.steps
    return {
      profile: Boolean(s?.profile.completed),
      identity: isKycApproved(s?.identity.status),
      liveness: isKycApproved(s?.liveness.status),
    }
  }, [status.data])

  // Steps go in order: one opens once everything before it is done, and a finished step can always be revisited.
  const unlocked = (id: StepId) => done[id] || steps.slice(0, steps.findIndex((s) => s.id === id)).every((s) => done[s.id])
  // Show the picked step if it is open, otherwise the first unfinished one.
  const active: StepId = chosen && unlocked(chosen) ? chosen : !done.profile ? 'profile' : !done.identity ? 'identity' : 'liveness'

  const refresh = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: KYC_KEY }), qc.invalidateQueries({ queryKey: ME_KEY })])
  }

  if (status.isPending) return <KycSkeleton />
  // A failed re-check keeps the page you were on.
  if (status.isLoadingError) {
    return (
      <>
        <PageHeader title="Complete KYC" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]} />
        <ErrorState error={status.error} onRetry={() => void status.refetch()} />
      </>
    )
  }

  const allDone = isKycApproved(status.data.kycStatus) || (done.profile && done.identity && done.liveness)
  const overall = kycStatusInfo(status.data.kycStatus)
  const look = statusLooks[overall.tone]
  const mark = overall.state === 'pending_review' ? 'clock' : look.mark
  const stepState = (id: StepId) => (id === 'profile' ? null : kycState(status.data.steps[id].status))
  const activeState = stepState(active)
  const activeStep = active === 'profile' ? null : status.data.steps[active]
  const failure = activeStep?.failureReason ? `Your last check did not pass. ${failureText(activeStep.failureReason)}` : undefined
  // With no attempts left, the advice must not send them straight back to try again.
  const spent = activeStep?.attemptsRemaining === 0 && (!activeStep.retryAvailableAt || isLater(activeStep.retryAvailableAt))
  const advice = spent ? 'Your attempts are used up for now. You can try again once they reset.' : overall.next
  const previous: StepId | null = active === 'liveness' ? 'identity' : active === 'identity' ? 'profile' : null
  // `flagged` notes (pending, rejected, ...) stay visible on phones; the rest are read out but not shown there.
  const stepNote = (id: StepId, body: string) => {
    if (done[id]) return { text: 'Completed', flagged: false }
    const state = stepState(id)
    if (state && state !== 'not_started' && state !== 'in_progress') return { text: kycStatusInfo(status.data.steps[id as 'identity' | 'liveness'].status).label, flagged: true }
    return { text: body, flagged: false }
  }

  const completed = steps.filter((s) => done[s.id]).length
  const routine = overall.state === 'not_started' || overall.state === 'in_progress'
  const countryCode = savedCountry ?? status.data.steps.profile.countryCode ?? undefined
  const country = countries.find((c) => c.code === countryCode)

  return (
    <>
      {/* A focused flow, so it stays narrow and centred. The form card is the only raised surface; the steps sit quietly on the page. */}
      <div className={LAYOUT}>
        <div className="flex flex-col gap-3 px-1 lg:gap-6 lg:px-0 lg:pt-3">
          {/* title and count share a line on small screens to keep this part short */}
          <div className="flex items-baseline justify-between gap-3 lg:block">
            <h1 className="font-display text-[22px] font-bold tracking-tight text-ink sm:text-2xl">Complete KYC</h1>
            <p className="mt-1 text-sm text-muted">
              {completed} of {steps.length} steps done
            </p>
          </div>

          <ol aria-label="Verification steps" className="grid grid-cols-3 lg:flex lg:flex-col lg:gap-2">
            {steps.map((s, i) => {
              const complete = done[s.id]
              const current = s.id === active && !allDone
              const locked = !allDone && !unlocked(s.id)
              const note = stepNote(s.id, s.id === 'identity' && country ? (country.region === 'nigeria' ? 'BVN or NIN' : 'Passport or licence') : s.body)
              const Icon = s.icon
              return (
                <li key={s.id} className="relative">
                  {i < steps.length - 1 && (
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-[17px] h-px w-[calc(150%-70px)] lg:left-7 lg:top-12 lg:h-4 lg:w-px',
                        i === 0 ? 'left-[44px]' : 'left-[calc(50%+26px)]',
                        complete ? 'bg-success-ink/70' : 'bg-gray-200',
                      )}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setActive(s.id)}
                    disabled={locked}
                    title={locked ? 'Finish the earlier steps first' : undefined}
                    aria-current={current ? 'step' : undefined}
                    className={cn(
                      'flex size-full flex-col gap-2 rounded-lg transition-[opacity,background-color] enabled:hover:opacity-75 lg:flex-row lg:items-center lg:gap-3 lg:rounded-2xl lg:p-2.5 lg:text-left',
                      current && 'lg:bg-primary-50',
                      i === 0 ? 'items-start text-left' : i === steps.length - 1 ? 'items-end text-right' : 'items-center text-center',
                    )}
                  >
                    <span
                      className={cn(
                        'relative grid size-9 shrink-0 place-items-center rounded-full',
                        complete ? 'bg-success-ink text-white' : current ? 'bg-action text-white' : 'bg-surface text-muted ring-1 ring-inset ring-line',
                      )}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                      {locked && (
                        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-surface text-muted ring-1 ring-line">
                          <Lock className="size-2.5" />
                        </span>
                      )}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className={cn('text-xs leading-4 sm:text-sm sm:leading-5', current ? 'font-semibold text-action-ink' : complete ? 'font-medium text-ink' : 'text-muted')}>
                        <span aria-hidden className="sm:hidden">
                          {s.short}
                        </span>
                        <span className="max-sm:sr-only">{s.title}</span>
                      </span>
                      <span className={cn('text-xs', note.flagged ? 'text-warning-ink' : 'text-muted', !note.flagged && !complete && 'max-sm:sr-only')}>{note.text}</span>
                      {locked && <span className="sr-only">Locked until the earlier steps are done</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {!allDone && (
            <section aria-label="Verification status" className="rounded-2xl border border-line bg-surface px-3.5 py-3 shadow-card lg:p-4">
              <div className="flex items-center gap-3">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', look.tint, look.ink)}>
                  <SecureShield mark={mark} className="size-6" />
                </span>
                <p className="min-w-0">
                  <span className="block text-xs leading-4 text-muted">Verification status</span>{' '}
                  <span className={cn('block text-[15px] font-semibold leading-5', look.ink)}>{overall.label}</span>
                </p>
              </div>
              <div aria-hidden className="mt-3 flex gap-1.5 max-lg:hidden">
                {steps.map((s) => (
                  <span key={s.id} className={cn('h-1 flex-1 rounded-full', done[s.id] ? 'bg-success-ink' : 'bg-gray-100')} />
                ))}
              </div>
              {/* The pending screen already explains itself. Phones skip the advice while nothing is wrong. */}
              {activeState !== 'pending_review' && <p className={cn('mt-3 text-xs leading-[18px] text-muted', routine && !spent && 'max-sm:sr-only')}>{advice}</p>}
            </section>
          )}
        </div>

        {/* One calm column that is only as tall as its step: back and skip on top, then the step and its main button. */}
        <div className="min-w-0 self-start overflow-hidden rounded-[1.5rem] border border-line bg-surface shadow-lift max-lg:w-full">
          {!allDone && (
            <div className="flex h-12 items-center justify-between gap-3 border-b border-line px-2 sm:px-4">
              {previous && (
                <button type="button" onClick={() => setActive(previous)} className="flex h-9 items-center gap-1 rounded-full pl-2 pr-3 text-sm font-medium text-muted transition-colors hover:bg-gray-50 hover:text-ink">
                  <ChevronLeft className="size-4" aria-hidden /> Back
                </button>
              )}
              <Link to="/dashboard" className="ml-auto flex h-9 items-center gap-1 rounded-full pl-3 pr-2 text-sm font-medium text-action-ink transition-colors hover:bg-primary-50">
                {activeState === 'pending_review' ? 'Go to dashboard' : 'Skip for now'} <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          )}
          <div className="px-4 py-5 sm:px-7 sm:py-6">
            <div key={allDone ? 'done' : activeState === 'pending_review' ? 'pending' : active} className="tab-enter">
              {allDone ? (
                <div className="flex flex-col items-center gap-3 py-5 text-center sm:gap-4 sm:py-8">
                  <span className="grid size-16 place-items-center rounded-full bg-success-ink text-white ring-8 ring-success-tint sm:size-20">
                    <ShieldCheck className="size-8 sm:size-10" aria-hidden />
                  </span>
                  <h2 className="mt-2 font-display text-xl font-bold sm:text-[28px]">Your identity is verified</h2>
                  <p className="max-w-[40ch] text-sm leading-6 text-muted sm:text-[15px]">Next, set up your income, wallets and split rules so your salary can be divided automatically.</p>
                  <Button size="lg" className="mt-2" onClick={() => navigate('/dashboard')}>
                    Continue to Setup Checklist <ArrowRight className="size-4" aria-hidden />
                  </Button>
                </div>
              ) : activeState === 'pending_review' ? (
                <div className="flex flex-col items-center gap-3 py-5 text-center sm:gap-4 sm:py-8">
                  <span className="grid size-16 place-items-center rounded-full bg-warning-tint text-warning-ink ring-8 ring-warning-tint/60 sm:size-20">
                    <Clock className="size-8 sm:size-10" aria-hidden />
                  </span>
                  <h2 className="mt-2 font-display text-xl font-bold sm:text-[28px]">{active === 'identity' ? 'Your identity check is pending' : 'Your selfie is being checked'}</h2>
                  <p className="max-w-[44ch] text-sm leading-6 text-muted sm:text-[15px]">This is not approved yet. We will update your status as soon as the result comes back. You can keep setting up wallets, recipients and rules in the meantime.</p>
                  <Button variant="outline" size="lg" onClick={() => void refresh()}>
                    Check again
                  </Button>
                </div>
              ) : active === 'profile' ? (
                <ProfileStep
                  countries={countries}
                  initialCountry={countryCode ?? 'NG'}
                  initialPhone={status.data.steps.profile.phoneNumber ?? ''}
                  onDone={async (code) => {
                    setSavedCountry(code)
                    await refresh()
                    setActive('identity')
                  }}
                />
              ) : active === 'identity' ? (
                <IdentityStep
                  key={countryCode}
                  country={country}
                  onChangeCountry={() => setActive('profile')}
                  done={done.identity}
                  attemptsRemaining={status.data.steps.identity.attemptsRemaining ?? undefined}
                  retryAvailableAt={status.data.steps.identity.retryAvailableAt}
                  failure={failure}
                  onFail={() => void refresh()}
                  onDone={async () => {
                    await refresh()
                    setActive('liveness')
                  }}
                />
              ) : (
                <LivenessStep
                  attemptsRemaining={status.data.steps.liveness.attemptsRemaining ?? undefined}
                  retryAvailableAt={status.data.steps.liveness.retryAvailableAt}
                  failure={failure}
                  onFail={() => void refresh()}
                  onDone={async () => {
                    await refresh()
                    setApproved(true)
                  }}
                />
              )}
            </div>
          </div>
          {!allDone && (
            <p className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-3 text-xs text-muted">
              <SecureShield mark="lock" className="size-4 shrink-0 text-success-ink" />
              Protected by an encrypted connection
            </p>
          )}
        </div>
      </div>

      <Modal
        open={approved}
        onOpenChange={setApproved}
        size="sm"
        hideClose
        title="Identity Approved"
        description="You're verified. Let's set up your salary partitions."
        footer={
          <Button fullWidth size="lg" onClick={() => navigate('/dashboard')}>
            Continue to Setup Checklist
          </Button>
        }
      >
        <div className="mb-2 grid place-items-center">
          <span className="grid size-16 place-items-center rounded-full bg-success-ink text-white ring-8 ring-success-tint">
            <Check className="size-8" strokeWidth={3} aria-hidden />
          </span>
        </div>
      </Modal>
    </>
  )
}

function ProfileStep({
  countries,
  initialCountry,
  initialPhone,
  onDone,
}: {
  countries: Country[]
  initialCountry: string
  initialPhone: string
  onDone: (countryCode: string) => Promise<void>
}) {
  const [code, setCode] = useState(initialCountry)
  const country = countries.find((c) => c.code === code) ?? countries[0]
  const [phone, setPhone] = useState(initialPhone ? nationalNumber(initialPhone, country.dialCode) : '')
  const [touched, setTouched] = useState(false)
  const mutation = useMutation({
    mutationFn: () => kycApi.saveProfile({ countryCode: country.code, phoneNumber: country.dialCode + nationalNumber(phone, country.dialCode) }),
    onSuccess: () => onDone(country.code),
  })
  const valid = isValidPhone(phone, country)

  return (
    <StepShell icon={UserRound} title="Profile basics" subtitle="Tell us where you're based and how to reach you.">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (valid) mutation.mutate()
        }}
      >
        <FormError message={mutation.isError ? errorMessage(mutation.error) : null} />
        <Field label="Country" hint={country.region === 'nigeria' ? "You'll verify with your BVN or NIN." : "You'll verify with a passport or driver's licence."}>
          {(control) => (
            <Select
              {...control}
              value={country.code}
              onValueChange={(next) => {
                setCode(next)
                setTouched(false)
                mutation.reset()
              }}
              options={countries.map((c) => ({ value: c.code, label: c.name }))}
            />
          )}
        </Field>
        <Field label="Mobile phone" error={touched && !valid ? `Enter a valid mobile number for ${country.name}, e.g. ${phoneExample(country.code).replaceAll(' ', '\u00a0')}` : undefined} hint="Used for account security alerts.">
          {(control) => (
            <div className="flex">
              <span className="grid shrink-0 place-items-center rounded-l-control border border-r-0 border-line bg-gray-50 px-3.5 text-[15px] tabular-nums text-ink-soft" aria-hidden>
                {country.dialCode}
              </span>
              <Input
                {...control}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder={`e.g. ${phoneExample(country.code)}`}
                className="min-w-0 rounded-l-none"
              />
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" fullWidth loading={mutation.isPending} className="mt-1">
          Save and continue <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>
    </StepShell>
  )
}

function LivenessStep({
  attemptsRemaining,
  retryAvailableAt,
  failure,
  onFail,
  onDone,
}: {
  attemptsRemaining?: number
  retryAvailableAt?: string | null
  failure?: string
  onFail: () => void
  onDone: () => Promise<void>
}) {
  const mutation = useMutation({ mutationFn: (selfie: Blob) => kycApi.liveness(selfie), onSuccess: onDone, onError: onFail })
  const err = mutation.error
  const hitLimit = err instanceof ApiError && err.status === 429
  const message =
    err instanceof ApiError && err.status === 409
      ? 'Complete the identity step first.'
      : mutation.isError && !hitLimit
        ? failureText(errorMessage(err))
        : failure
  return (
    <StepShell icon={ScanFace} title="Biometrics liveness" subtitle="Take a quick selfie so we can confirm it's really you.">
      <FormError message={message} />
      <Liveness busy={mutation.isPending} onCapture={(b) => mutation.mutate(b)} />
      <AttemptsNote remaining={attemptsRemaining} retryAt={retryAvailableAt} hitLimit={hitLimit} showBelow={5} />
    </StepShell>
  )
}

/** The page's own shape while the status loads, so nothing moves when it arrives. */
function KycSkeleton() {
  return (
    <div role="status" aria-label="Loading verification status" className={LAYOUT}>
      <div className="flex flex-col gap-3 px-1 lg:gap-6 lg:px-0 lg:pt-3">
        <div className="flex items-baseline justify-between gap-3 lg:block">
          <h1 className="font-display text-[22px] font-bold tracking-tight text-ink sm:text-2xl">Complete KYC</h1>
          <Skeleton className="h-4 w-24 lg:mt-2" />
        </div>
        <div className="grid grid-cols-3 lg:flex lg:flex-col lg:gap-2">
          {steps.map((step, i) => (
            <div key={step.id} className={cn('flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3 lg:p-2.5', i === 0 ? 'items-start' : i === 1 ? 'items-center' : 'items-end')}>
              <span className="size-9 shrink-0 rounded-full bg-gray-100 motion-safe:animate-pulse" />
              <span className={cn('flex flex-col gap-1.5', i === 1 ? 'max-lg:items-center' : i === 2 && 'max-lg:items-end')}>
                <Skeleton className="h-3 w-16 sm:w-28" />
                <Skeleton className="h-3 w-12 sm:w-20" />
              </span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-line bg-surface px-3.5 py-3 shadow-card lg:p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          </div>
          <div className="mt-3 flex gap-1.5 max-lg:hidden">
            {steps.map((step) => (
              <span key={step.id} className="h-1 flex-1 rounded-full bg-gray-100" />
            ))}
          </div>
          <Skeleton className="mt-3 h-3 w-4/5 max-sm:hidden" />
        </div>
      </div>

      <div className="min-w-0 self-start overflow-hidden rounded-[1.5rem] border border-line bg-surface shadow-lift max-lg:w-full">
        <div className="flex h-12 items-center justify-end border-b border-line px-4">
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex flex-col gap-4 px-4 py-5 sm:gap-5 sm:px-7 sm:py-6">
          <div className="flex items-center gap-3.5">
            <Skeleton className="size-12 shrink-0 rounded-2xl max-sm:hidden" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
          </div>
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-11 w-full rounded-control sm:h-12" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-control sm:h-12" />
        </div>
        <div className="flex justify-center border-t border-line px-4 py-3">
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
    </div>
  )
}
