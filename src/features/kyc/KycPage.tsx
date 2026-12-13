import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleDashed, Clock, Globe, IdCard, Landmark, Lock, ScanFace, Shield, ShieldAlert, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { ErrorState, FormError, ListSkeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Segmented } from '@/components/ui/Tabs'
import { PageHeader } from '@/components/layout/PageHeader'
import { ME_KEY } from '@/features/auth/auth-context'
import { ApiError, errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { KYC_KEY, kycApi } from './api'
import { Liveness } from './Liveness'
import { isKycApproved, kycState, kycStatusInfo } from './status'

type StepId = 'profile' | 'identity' | 'liveness'
const steps: { id: StepId; title: string; body: string; icon: LucideIcon }[] = [
  { id: 'profile', title: 'Profile Basics', body: 'Country and phone number', icon: UserRound },
  { id: 'identity', title: 'Identity Verification', body: 'BVN or NIN', icon: IdCard },
  { id: 'liveness', title: 'Biometrics Liveness', body: 'A quick selfie', icon: ScanFace },
]

const NG_PHONE = /^0?[789]\d{9}$/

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
        {status.isPending ? <ListSkeleton label="Loading verification status" /> : <ErrorState error={status.error} onRetry={() => void status.refetch()} />}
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
              const note = stepNote(s.id, s.body)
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

          {!allDone && (
            <section aria-label="Verification status" className={cn('grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-2xl px-3 py-2 lg:py-3', look.box)}>
              <span className={cn('grid size-8 place-items-center rounded-full bg-surface lg:size-9', look.ink)}>
                <StatusIcon className="size-[18px]" aria-hidden />
              </span>
              <p className="flex flex-wrap items-baseline gap-x-2 lg:block">
                <span className="text-xs leading-4 text-muted lg:block">Verification status</span>{' '}
                <span className={cn('text-sm font-semibold leading-5 lg:block', look.ink)}>{overall.label}</span>
              </p>
              {/* The pending screen already explains itself. Phones show only the status while nothing is wrong. */}
              {activeState !== 'pending_review' && (
                <p className={cn('col-span-2 mt-2 text-xs leading-[18px] text-muted', (overall.state === 'not_started' || overall.state === 'in_progress') && 'max-sm:sr-only')}>{overall.next}</p>
              )}
            </section>
          )}
        </div>

        {/* One calm column: back and skip on top, then the step and its main button. */}
        <div className="flex min-w-0 flex-col justify-center rounded-[1.75rem] border border-line bg-surface px-4 py-5 shadow-lift sm:px-8 sm:py-8">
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
                <div className="flex flex-col items-center gap-4 py-8 text-center">
                  <span className="grid size-20 place-items-center rounded-full bg-success-tint text-success-ink ring-8 ring-success-tint/60">
                    <ShieldCheck className="size-10" aria-hidden />
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold sm:text-[28px]">Your identity is verified</h2>
                  <p className="max-w-[40ch] text-[15px] leading-6 text-muted">Next, set up your income, wallets and split rules so your salary can be divided automatically.</p>
                  <Button size="lg" className="mt-2" onClick={() => navigate('/dashboard')}>
                    Continue to Setup Checklist <ArrowRight className="size-4" aria-hidden />
                  </Button>
                </div>
              ) : activeState === 'pending_review' ? (
                <div className="flex flex-col items-center gap-4 py-8 text-center">
                  <span className="grid size-20 place-items-center rounded-full bg-warning-tint text-warning-ink ring-8 ring-warning-tint/60">
                    <Clock className="size-10" aria-hidden />
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold sm:text-[28px]">{active === 'identity' ? 'Your identity check is pending' : 'Your selfie is being checked'}</h2>
                  <p className="max-w-[44ch] text-[15px] leading-6 text-muted">This is not approved yet. We will update your status as soon as the result comes back. You can keep setting up wallets, recipients and rules in the meantime.</p>
                  <Button variant="outline" size="lg" onClick={() => void refresh()}>
                    Check again
                  </Button>
                </div>
              ) : active === 'profile' ? (
                <ProfileStep
                  initialPhone={status.data.steps.profile.phoneNumber ?? ''}
                  onDone={async () => {
                    await refresh()
                    setActive('identity')
                  }}
                />
              ) : active === 'identity' ? (
                <IdentityStep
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

function StepShell({ icon: Icon, title, subtitle, children }: { icon: LucideIcon; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-5">
      <div>
        <span aria-hidden className="mb-3 grid size-12 place-items-center rounded-2xl bg-gradient-to-br max-sm:hidden from-primary-50 to-primary-150 text-action ring-1 ring-inset ring-primary-200">
          <Icon className="size-6" />
        </span>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{title}</h2>
        <p className="mt-1.5 text-[15px] leading-6 text-muted">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

function ProfileStep({ initialPhone, onDone }: { initialPhone: string; onDone: () => Promise<void> }) {
  const [phone, setPhone] = useState(initialPhone.replace(/^\+?234/, '0'))
  const [touched, setTouched] = useState(false)
  const mutation = useMutation({
    mutationFn: () => kycApi.saveProfile({ countryCode: 'NG', phoneNumber: `+234${phone.replace(/\D/g, '').replace(/^0/, '')}` }),
    onSuccess: onDone,
  })
  const digits = phone.replace(/\s/g, '')
  const invalid = touched && !NG_PHONE.test(digits)

  return (
    <StepShell icon={UserRound} title="Profile basics" subtitle="Tell us where you're based and how to reach you.">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (NG_PHONE.test(digits)) mutation.mutate()
        }}
      >
        <FormError message={mutation.isError ? errorMessage(mutation.error) : null} />
        <Field label="Country">
          <Select value="NG" onValueChange={() => undefined} options={[{ value: 'NG', label: 'Nigeria' }]} />
        </Field>
        <Field label="Mobile phone" error={invalid ? 'Enter a valid Nigerian mobile number, e.g. 803 456 7890' : undefined} hint="Used for account security alerts.">
          {(control) => (
            <div className="flex">
              <span className="grid h-12 shrink-0 place-items-center rounded-l-control border border-r-0 border-line bg-gray-50 px-3.5 text-[15px] text-ink-soft" aria-hidden>
                +234
              </span>
              <Input
                {...control}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="803 456 7890"
                className="min-w-0 rounded-l-none"
              />
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" fullWidth loading={mutation.isPending} className="mt-2">
          Save and continue <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>
    </StepShell>
  )
}

function IdentityStep({ done, attemptsRemaining, onDone }: { done: boolean; attemptsRemaining?: number; onDone: () => Promise<void> }) {
  const [region, setRegion] = useState<'nigeria' | 'international'>('nigeria')
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn')
  const [id, setId] = useState('')
  const [touched, setTouched] = useState(false)
  const mutation = useMutation({ mutationFn: () => kycApi.verifyNigeria({ method, idNumber: id }), onSuccess: onDone })
  const invalid = touched && !/^\d{11}$/.test(id)
  const label = method === 'bvn' ? 'Bank Verification Number (BVN)' : 'National Identification Number (NIN)'
  const err = mutation.error
  const message =
    err instanceof ApiError && err.status === 429
      ? 'Too many attempts. Please wait a bit before trying again.'
      : err instanceof ApiError && err.status === 503
        ? 'Our identity provider is unavailable right now. Please try again shortly.'
        : mutation.isError
          ? errorMessage(err)
          : null

  return (
    <StepShell icon={IdCard} title="Select verification region" subtitle="We check your ID against your account name.">
      <div role="radiogroup" aria-label="Verification region" className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <button
          type="button"
          role="radio"
          aria-checked={region === 'nigeria'}
          onClick={() => setRegion('nigeria')}
          className="relative flex flex-col items-start gap-2.5 rounded-2xl border-2 border-action bg-gradient-to-br from-primary-50 to-surface p-3.5 text-left shadow-card sm:flex-row sm:items-center sm:gap-3"
        >
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-action text-white">
            <Landmark className="size-[18px]" />
          </span>
          <span aria-hidden className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-action text-white">
            <Check className="size-3" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold text-ink">Nigeria Identity</span>
            <span className="text-[13px] text-muted">BVN or NIN</span>
          </span>
        </button>
        <button type="button" role="radio" aria-checked={false} aria-disabled disabled className="flex cursor-not-allowed flex-col items-start gap-2.5 rounded-2xl border-2 border-dashed border-line p-3.5 text-left sm:flex-row sm:items-center sm:gap-3">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-600">
            <Globe className="size-[18px]" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold text-muted">International ID</span>
            <span className="text-[13px] text-muted">Coming soon</span>
          </span>
        </button>
      </div>

      {done && <p className="rounded-control bg-success-tint px-3.5 py-3 text-sm text-success-ink">Your identity number is already verified.</p>}

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (/^\d{11}$/.test(id)) mutation.mutate()
        }}
      >
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-ink-soft">Verification method</p>
          <Segmented
            label="ID type"
            className="w-full [&>[role=tab]]:flex-1"
            value={method}
            onValueChange={(v) => {
              setMethod(v)
              setId('')
              setTouched(false)
            }}
            items={[
              { value: 'bvn', label: 'BVN' },
              { value: 'nin', label: 'NIN' },
            ]}
          />
        </div>
        <FormError message={message} />
        <Field label={label} error={invalid ? 'Enter exactly 11 digits' : undefined} hint={
            <span className="flex justify-between gap-3">
              <span>{method === 'bvn' ? 'Dial *565*0# on your registered phone to get your BVN.' : 'Your 11-digit NIN from your NIN slip.'}</span>
              <span className="shrink-0 tabular-nums">{id.length}/11</span>
            </span>
          }
        >
          <Input
            inputMode="numeric"
            autoComplete="off"
            maxLength={11}
            value={id}
            onChange={(e) => setId(e.target.value.replace(/\D/g, ''))}
            placeholder="22234918239"
            className="tracking-[0.12em] tabular-nums placeholder:tracking-normal"
          />
        </Field>
        {attemptsRemaining !== undefined && attemptsRemaining < 3 && <p className="text-[13px] text-muted">{attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining.</p>}
        <Button type="submit" size="lg" fullWidth loading={mutation.isPending} className="mt-2">
          Verify {method.toUpperCase()} <ArrowRight className="size-4" aria-hidden />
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
