import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Check, Globe, IdCard, Landmark, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Segmented } from '@/components/ui/Tabs'
import { ApiError, errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { kycApi } from './api'
import { AttemptsNote } from './AttemptsNote'
import { Callout } from './Callout'
import type { Country, Region } from './countries'
import { DocumentForm } from './DocumentForm'
import { failureText, isLater } from './status'
import { StepShell } from './StepShell'

const REGIONS: { value: Region; title: string; body: string; icon: LucideIcon }[] = [
  { value: 'nigeria', title: 'Nigeria ID', body: 'BVN or NIN', icon: Landmark },
  { value: 'international', title: 'International ID', body: 'Passport or licence', icon: Globe },
]

interface Props {
  /** The country saved on the profile step; unknown if the server does not say. */
  country?: Country
  done: boolean
  attemptsRemaining?: number
  retryAvailableAt?: string | null
  /** Why the last check did not pass, if it did not. */
  failure?: string
  onFail: () => void
  onChangeCountry: () => void
  onDone: () => Promise<void>
}

export function IdentityStep({ country, done, attemptsRemaining, retryAvailableAt, failure, onFail, onChangeCountry, onDone }: Props) {
  const [picked, setPicked] = useState<Region | null>(null)
  const [hitLimit, setHitLimit] = useState(false)
  const region = picked ?? country?.region ?? 'nigeria'
  // Each region's ID only works for its own countries, so say so instead of letting the upload fail.
  const mismatch = country !== undefined && country.region !== region
  // Only hold the button while the server has given a time that is still ahead; otherwise let it decide.
  const blocked = (hitLimit || attemptsRemaining === 0) && isLater(retryAvailableAt)
  const form = {
    onDone,
    failure,
    blocked,
    onFail: (error: unknown) => {
      if (error instanceof ApiError && error.status === 429) setHitLimit(true)
      onFail()
    },
  }

  return (
    <StepShell icon={IdCard} title="Select verification region" subtitle="We check your ID against your account name.">
      <div role="radiogroup" aria-label="Verification region" className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {REGIONS.map(({ value, title, body, icon: Icon }) => {
          const on = region === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setPicked(value)}
              onKeyDown={(e) => {
                if (!e.key.startsWith('Arrow')) return
                e.preventDefault()
                // Two choices, so any arrow moves to the other one.
                const other = e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[aria-checked="false"]')
                other?.focus()
                other?.click()
              }}
              className={cn(
                'relative flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-3 sm:p-3.5',
                on ? 'border-action bg-gradient-to-br from-primary-50 to-surface shadow-card' : 'border-line hover:border-gray-300 hover:bg-gray-50',
              )}
            >
              <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-xl', on ? 'bg-action text-white' : 'bg-gray-50 text-gray-600')}>
                <Icon className="size-[18px]" />
              </span>
              {on && (
                <span aria-hidden className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-action text-white sm:right-3 sm:top-3">
                  <Check className="size-3" />
                </span>
              )}
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold text-ink max-[359px]:text-[13px]">{title}</span>
                <span className="text-xs text-muted sm:text-[13px]">{body}</span>
              </span>
            </button>
          )
        })}
      </div>

      {done && <Callout icon={ShieldCheck} tone="success" title="Your identity is already verified." />}

      {mismatch ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-4">
          <p className="text-sm text-ink-soft">
            Your country is set to {country.name}, so verify with {country.region === 'nigeria' ? 'your BVN or NIN' : 'a passport or driver’s licence'}. If you live somewhere else, change your country first.
          </p>
          <Button variant="outline" size="sm" onClick={onChangeCountry}>
            Change country
          </Button>
        </div>
      ) : (
        <>
          {region === 'nigeria' ? <NigeriaForm {...form} /> : <DocumentForm {...form} />}
          <AttemptsNote remaining={attemptsRemaining} retryAt={retryAvailableAt} hitLimit={hitLimit} showBelow={3} daily />
        </>
      )}
    </StepShell>
  )
}

interface FormProps {
  failure?: string
  blocked: boolean
  onFail: (error: unknown) => void
  onDone: () => Promise<void>
}

function NigeriaForm({ failure, blocked, onFail, onDone }: FormProps) {
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn')
  const [id, setId] = useState('')
  const [touched, setTouched] = useState(false)
  const mutation = useMutation({ mutationFn: () => kycApi.verifyNigeria({ method, idNumber: id }), onSuccess: onDone, onError: onFail })
  const invalid = touched && !/^\d{11}$/.test(id)
  const label = method === 'bvn' ? 'Bank Verification Number (BVN)' : 'National Identification Number (NIN)'
  const err = mutation.error
  // Too many tries is explained under the form, so it is not repeated here.
  const message =
    err instanceof ApiError && err.status === 503
      ? 'Our identity provider is unavailable right now. Please try again shortly.'
      : mutation.isError && !(err instanceof ApiError && err.status === 429)
        ? failureText(errorMessage(err))
        : failure

  return (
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
            mutation.reset()
          }}
          items={[
            { value: 'bvn', label: 'BVN' },
            { value: 'nin', label: 'NIN' },
          ]}
        />
      </div>
      <FormError message={message} />
      <Field
        label={label}
        error={invalid ? 'Enter exactly 11 digits' : undefined}
        hint={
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
          placeholder={`Enter your ${method.toUpperCase()}`}
          className="tracking-[0.12em] tabular-nums placeholder:tracking-normal"
        />
      </Field>
      <Button type="submit" size="lg" fullWidth loading={mutation.isPending} disabled={blocked} className="mt-1">
        Verify {method.toUpperCase()} <ArrowRight className="size-4" aria-hidden />
      </Button>
    </form>
  )
}
