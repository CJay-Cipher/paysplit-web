import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleDashed, Clock, IdCard, Lock, ScanFace, Shield, ShieldAlert, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react'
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
import { isValidPhone, nationalNumber, phoneExample, useCountries, type Country } from './countries'
import { IdentityStep } from './IdentityStep'
import { Liveness } from './Liveness'
import { isKycApproved, kycState, kycStatusInfo } from './status'
import { StepShell } from './StepShell'

type StepId = 'profile' | 'identity' | 'liveness'
const steps: { id: StepId; title: string; body: string; icon: LucideIcon }[] = [
  { id: 'profile', title: 'Profile Basics', body: 'Country and phone number', icon: UserRound },
  { id: 'identity', title: 'Identity Verification', body: 'Your ID', icon: IdCard },
  { id: 'liveness', title: 'Biometrics Liveness', body: 'A quick selfie', icon: ScanFace },
]

// The status block only informs: a soft tint and a matching icon, with no border, shadow or button.
const statusLooks: Record<ReturnType<typeof kycStatusInfo>['tone'], { box: string; ink: string; icon: LucideIcon }> = {
  neutral: { box: 'bg-gray-50', ink: 'text-ink-soft', icon: Shield },
  info: { box: 'bg-primary-50', ink: 'text-action-ink', icon: CircleDashed },
  warning: { box: 'bg-warning-tint', ink: 'text-warning-ink', icon: ShieldAlert },
  success: { box: 'bg-success-tint', ink: 'text-success-ink', icon: ShieldCheck },
  danger: { box: 'bg-danger-tint', ink: 'text-danger-ink', icon: ShieldAlert },
}

export default function KycPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const status = useQuery({ queryKey: KYC_KEY, queryFn: kycApi.status })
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

  if (status.isPending || status.isError) {
    return (
      <>
        <PageHeader title="Complete KYC" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]} />
        {status.isPending ? <KycSkeleton /> : <ErrorState error={status.error} onRetry={() => void status.refetch()} />}
      </>
    )
  }

  const allDone = isKycApproved(status.data.kycStatus) || (done.profile && done.identity && done.liveness)
  const overall = kycStatusInfo(status.data.kycStatus)
  const look = statusLooks[overall.tone]
  const StatusIcon = overall.state === 'pending_review' ? Clock : look.icon
  const stepState = (id: StepId) => (id === 'profile' ? null : kycState(status.data.steps[id].status))
  const activeState = stepState(active)
  const activeStep = active === 'profile' ? null : status.data.steps[active]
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
      {/* The form card is the only raised surface, so it is where the eye goes. The steps sit quietly on the page. */}
      <div className="grid gap-4 sm:gap-5 lg:min-h-[620px] lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <div className="flex flex-col gap-3 px-1 lg:gap-7 lg:py-8">
          {/* title and count share a line on small screens to keep this part short */}
          <div className="flex items-baseline justify-between gap-3 lg:block">
            <h1 className="font-display text-[22px] font-bold tracking-tight text-ink sm:text-2xl">Complete KYC</h1>
            <p className="mt-1 text-sm text-muted">
              {completed} of {steps.length} steps done
            </p>
          </div>

          <ol aria-label="Verification steps" className="grid grid-cols-3 lg:flex lg:flex-col lg:gap-3">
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
                        'absolute top-[17px] h-px w-[calc(150%-70px)] lg:left-[18px] lg:top-11 lg:h-5 lg:w-px',
                        i === 0 ? 'left-[44px]' : 'left-[calc(50%+26px)]',
                        complete ? 'bg-success-ink' : 'bg-gray-200',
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
                      'flex size-full flex-col gap-2 rounded-lg transition-opacity enabled:hover:opacity-75 lg:flex-row lg:items-center lg:gap-3 lg:py-1.5 lg:text-left',
                      i === 0 ? 'items-start text-left' : i === steps.length - 1 ? 'items-end text-right' : 'items-center text-center',
                    )}
                  >
                    <span
                      className={cn(
                        'relative grid size-9 shrink-0 place-items-center rounded-full',
                        complete ? 'bg-success-tint text-success-ink' : current ? 'bg-action text-white' : 'bg-surface text-muted ring-1 ring-inset ring-line',
                      )}
                    >
                      {complete ? <Check className="size-[18px]" aria-hidden /> : <Icon className="size-[18px]" aria-hidden />}
                      {locked && (
                        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-surface text-muted ring-1 ring-line">
                          <Lock className="size-2.5" />
                        </span>
                      )}
                    </span>
                    <span className="flex flex-col max-sm:max-w-[88px]">
                      <span className={cn('text-xs leading-4 sm:text-sm sm:leading-5', current ? 'font-semibold text-action-ink' : complete ? 'font-medium text-ink' : 'text-muted')}>{s.title}</span>
                      <span className={cn('text-xs', note.flagged ? 'text-warning-ink' : 'text-muted', !note.flagged && !complete && 'max-sm:sr-only')}>{note.text}</span>
                      {locked && <span className="sr-only">Locked until the earlier steps are done</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {/* On phones the steps above already say how far along you are, so this shows only when something needs saying. */}
          {!allDone && (
            <section aria-label="Verification status" className={cn('grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-2xl px-3 py-2 lg:py-3', look.box, routine && 'max-sm:sr-only')}>
              <span className={cn('grid size-8 place-items-center rounded-full bg-surface lg:size-9', look.ink)}>
                <StatusIcon className="size-[18px]" aria-hidden />
              </span>
              <p className="flex flex-wrap items-baseline gap-x-2 lg:block">
                <span className="text-xs leading-4 text-muted lg:block">Verification status</span>{' '}
                <span className={cn('text-sm font-semibold leading-5 lg:block', look.ink)}>{overall.label}</span>
              </p>
              {/* The pending screen already explains itself. Phones show only the status while nothing is wrong. */}
              {activeState !== 'pending_review' && (
                <p className={cn('col-span-2 mt-2 text-xs leading-[18px] text-muted', routine && 'max-sm:sr-only')}>{overall.next}</p>
              )}
            </section>
          )}
        </div>

        {/* One calm column: back and skip on top, then the step and its main button. */}
        <div className="flex min-w-0 flex-col justify-center rounded-[1.5rem] border border-line bg-surface px-4 py-4 shadow-lift sm:rounded-[1.75rem] sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-[540px] xl:max-w-[620px]">
            {!allDone && (
              <div className="mb-3 flex items-center justify-between gap-3">
                {previous && (
                  <button type="button" onClick={() => setActive(previous)} className="-ml-2 flex h-9 items-center gap-1 rounded-full pl-2 pr-3 text-sm font-medium text-muted transition-colors hover:bg-gray-50 hover:text-ink">
                    <ChevronLeft className="size-4" aria-hidden /> Back
                  </button>
                )}
                <Link to="/dashboard" className="-mr-2 ml-auto flex h-9 items-center gap-1 rounded-full pl-3 pr-2 text-sm font-medium text-action-ink transition-colors hover:bg-primary-50">
                  {activeState === 'pending_review' ? 'Go to dashboard' : 'Skip for now'} <ChevronRight className="size-4" aria-hidden />
                </Link>
              </div>
            )}
            <div key={allDone ? 'done' : activeState === 'pending_review' ? 'pending' : active} className="tab-enter">
              {!allDone && activeStep?.failureReason && (
                <div className="mb-4">
                  <FormError message={activeStep.failureReason} />
                </div>
              )}
              {allDone ? (
                <div className="flex flex-col items-center gap-3 py-5 text-center sm:gap-4 sm:py-8">
                  <span className="grid size-16 place-items-center rounded-full bg-success-tint text-success-ink ring-8 ring-success-tint/60 sm:size-20">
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
                  onDone={async () => {
                    await refresh()
                    setActive('liveness')
                  }}
                />
              ) : (
                <LivenessStep
                  attemptsRemaining={status.data.steps.liveness.attemptsRemaining ?? undefined}
                  onDone={async () => {
                    await refresh()
                    setApproved(true)
                  }}
                />
              )}
            </div>
            {!allDone && (
              <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
                <Lock className="size-3.5 shrink-0" aria-hidden /> Your details are sent over a secure connection.
              </p>
            )}
          </div>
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
          <span className="grid size-16 place-items-center rounded-full bg-success-tint text-success-ink ring-8 ring-success-tint/60">
            <Check className="size-8" aria-hidden />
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
                placeholder={phoneExample(country.code)}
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

function LivenessStep({ attemptsRemaining, onDone }: { attemptsRemaining?: number; onDone: () => Promise<void> }) {
  const mutation = useMutation({ mutationFn: (selfie: Blob) => kycApi.liveness(selfie), onSuccess: onDone })
  const err = mutation.error
  const message =
    err instanceof ApiError && err.status === 409
      ? 'Complete the identity step first.'
      : err instanceof ApiError && err.status === 422
        ? `We couldn't match that photo. ${err.message}`
        : mutation.isError
          ? errorMessage(err)
          : null
  return (
    <StepShell icon={ScanFace} title="Biometrics liveness" subtitle="Take a quick selfie so we can confirm it's really you.">
      <FormError message={message} />
      <Liveness busy={mutation.isPending} onCapture={(b) => mutation.mutate(b)} />
      {attemptsRemaining !== undefined && attemptsRemaining < 5 && <p className="text-center text-[13px] text-muted">{attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining.</p>}
    </StepShell>
  )
}

/** The page's own shape while the status loads: title, three steps and the form card. */
function KycSkeleton() {
  return (
    <div role="status" aria-label="Loading verification status" className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
      <div className="grid grid-cols-3 gap-3 lg:flex lg:flex-col">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-2xl lg:h-12" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-[1.5rem] lg:h-[560px]" />
    </div>
  )
}
