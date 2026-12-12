import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Clock, Globe, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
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
const steps: { id: StepId; title: string; body: string }[] = [
  { id: 'profile', title: 'Profile Basics', body: 'Country and phone number' },
  { id: 'identity', title: 'Identity Verification', body: 'BVN or NIN' },
  { id: 'liveness', title: 'Biometrics Liveness', body: 'A quick selfie' },
]

const NG_PHONE = /^0?[789]\d{9}$/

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

  // Until the person picks a step, show the first unfinished one.
  const active: StepId = chosen ?? (!done.profile ? 'profile' : !done.identity ? 'identity' : 'liveness')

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
  const stepState = (id: StepId) => (id === 'profile' ? null : kycState(status.data.steps[id].status))
  const activeState = stepState(active)
  const activeStep = active === 'profile' ? null : status.data.steps[active]
  const stepNote = (id: StepId, body: string) => {
    const state = stepState(id)
    return state && state !== 'not_started' && state !== 'in_progress' ? kycStatusInfo(status.data.steps[id as 'identity' | 'liveness'].status).label : body
  }

  return (
    <>
      <PageHeader title="Complete KYC" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]} />
      {!allDone && (
        <section aria-label="Verification status" className="mb-4 flex flex-col gap-1.5 rounded-[1rem] border border-line bg-surface px-4 py-3 shadow-card sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-medium text-ink">Verification status</span>
            <Badge tone={overall.tone}>{overall.label}</Badge>
          </div>
          <p className="text-[13px] text-muted sm:flex-1">{activeStep?.failureReason ? `${activeStep.failureReason} ${overall.next}` : overall.next}</p>
        </section>
      )}
      <div className="grid gap-4 lg:grid-cols-[320px_1fr] lg:gap-6">
        <Card className="h-fit">
          <ol aria-label="Verification steps" className="flex gap-2 overflow-x-auto p-1 lg:flex-col lg:gap-1">
            {steps.map((s, i) => {
              const complete = done[s.id]
              const current = s.id === active
              return (
                <li key={s.id} className="min-w-[200px] flex-1 lg:min-w-0">
                  <button
                    type="button"
                    onClick={() => setActive(s.id)}
                    aria-current={current ? 'step' : undefined}
                    className={cn('flex w-full items-center gap-3 rounded-control p-3 text-left transition-colors', current ? 'bg-primary-50' : 'hover:bg-gray-50')}
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold',
                        complete ? 'bg-success-ink text-white' : current ? 'bg-action text-white' : 'bg-gray-100 text-muted',
                      )}
                    >
                      {complete ? <Check className="size-4" aria-hidden /> : i + 1}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{s.title}</span>
                      <span className="block text-[13px] text-muted">{complete ? 'Completed' : stepNote(s.id, s.body)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <Card className="p-3.5 sm:p-6">
          <div key={allDone ? 'done' : activeState === 'pending_review' ? 'pending' : active} className="tab-enter">
          {allDone ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-success-tint text-success-ink">
                <ShieldCheck className="size-7" aria-hidden />
              </span>
              <h2 className="text-xl font-semibold">Your identity is verified</h2>
              <p className="max-w-[40ch] text-sm text-muted">Next, set up your income, wallets and split rules so your salary can be divided automatically.</p>
              <Button onClick={() => navigate('/dashboard')}>Continue to Setup Checklist</Button>
            </div>
          ) : activeState === 'pending_review' ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-warning-tint text-warning-ink">
                <Clock className="size-7" aria-hidden />
              </span>
              <h2 className="text-xl font-semibold">{active === 'identity' ? 'Your identity check is pending' : 'Your selfie is being checked'}</h2>
              <p className="max-w-[44ch] text-sm text-muted">This is not approved yet. We will update your status as soon as the result comes back. You can keep setting up wallets, recipients and rules in the meantime.</p>
              <Button variant="outline" onClick={() => void refresh()}>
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
              onBack={() => setActive('profile')}
              onDone={async () => {
                await refresh()
                setActive('liveness')
              }}
            />
          ) : (
            <LivenessStep
              attemptsRemaining={status.data.steps.liveness.attemptsRemaining ?? undefined}
              onBack={() => setActive('identity')}
              onDone={async () => {
                await refresh()
                setApproved(true)
              }}
            />
          )}
          </div>
        </Card>
      </div>

      <Modal
        open={approved}
        onOpenChange={setApproved}
        size="sm"
        title="Identity Approved"
        description="You're verified. Let's set up your salary partitions."
        footer={
          <Link to="/dashboard">
            <Button fullWidth size="lg">
              Continue to Setup Checklist
            </Button>
          </Link>
        }
      >
        <div className="mb-2 grid place-items-center">
          <span className="grid size-16 place-items-center rounded-full bg-success-tint text-success-ink">
            <Check className="size-8" aria-hidden />
          </span>
        </div>
      </Modal>
    </>
  )
}

function StepShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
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
    <StepShell title="Profile basics" subtitle="Tell us where you're based and how to reach you.">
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
          <div className="flex gap-2">
            <span className="grid h-12 shrink-0 place-items-center rounded-control border border-line bg-gray-50 px-3.5 text-[15px] text-ink-soft" aria-hidden>
              +234
            </span>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="803 456 7890"
              aria-label="Mobile phone, without country code"
            />
          </div>
        </Field>
        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={mutation.isPending} className="w-full sm:w-auto">
            Save and continue
          </Button>
        </div>
      </form>
    </StepShell>
  )
}

function IdentityStep({ done, attemptsRemaining, onBack, onDone }: { done: boolean; attemptsRemaining?: number; onBack: () => void; onDone: () => Promise<void> }) {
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
    <StepShell title="Select verification region" subtitle="We check your ID against your account name.">
      <div role="radiogroup" aria-label="Verification region" className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          role="radio"
          aria-checked={region === 'nigeria'}
          onClick={() => setRegion('nigeria')}
          className={cn('flex flex-col items-start gap-1 rounded-control border p-4 text-left', region === 'nigeria' ? 'border-action bg-primary-50' : 'border-line hover:bg-gray-50')}
        >
          <span className="text-sm font-semibold">Nigeria Identity</span>
          <span className="text-[13px] text-muted">BVN or NIN</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={false}
          aria-disabled
          disabled
          className="flex cursor-not-allowed flex-col items-start gap-1 rounded-control border border-line p-4 text-left opacity-60"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="size-4" aria-hidden /> International ID
          </span>
          <span className="text-[13px] text-muted">Coming soon</span>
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
        <Segmented
          label="ID type"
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
        <FormError message={message} />
        <Field label={label} error={invalid ? 'Enter exactly 11 digits' : undefined} hint={method === 'bvn' ? 'Dial *565*0# on your registered phone to get your BVN.' : 'Your 11-digit NIN from your NIN slip.'}>
          <Input
            inputMode="numeric"
            autoComplete="off"
            maxLength={11}
            value={id}
            onChange={(e) => setId(e.target.value.replace(/\D/g, ''))}
            placeholder="22234918239"
          />
        </Field>
        {attemptsRemaining !== undefined && attemptsRemaining < 3 && <p className="text-[13px] text-muted">{attemptsRemaining} attempts remaining.</p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button variant="outline" size="lg" onClick={onBack}>
            Previous
          </Button>
          <Button type="submit" size="lg" loading={mutation.isPending}>
            Verify {method.toUpperCase()}
          </Button>
        </div>
      </form>
    </StepShell>
  )
}

function LivenessStep({ attemptsRemaining, onBack, onDone }: { attemptsRemaining?: number; onBack: () => void; onDone: () => Promise<void> }) {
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
    <StepShell title="Biometrics liveness" subtitle="Take a quick selfie so we can confirm it's really you.">
      <FormError message={message} />
      <Liveness busy={mutation.isPending} onCapture={(b) => mutation.mutate(b)} />
      {attemptsRemaining !== undefined && attemptsRemaining < 5 && <p className="text-center text-[13px] text-muted">{attemptsRemaining} attempts remaining.</p>}
      <div className="flex justify-start">
        <Button variant="outline" onClick={onBack}>
          Previous
        </Button>
      </div>
    </StepShell>
  )
}
