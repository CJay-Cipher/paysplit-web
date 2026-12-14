import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertTriangle, Info, Landmark, Wallet as WalletIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ErrorState, FormError, Skeleton } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { PercentInput } from '@/components/ui/PercentInput'
import { Select } from '@/components/ui/Select'
import { Switch } from '@/components/ui/Switch'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { cn } from '@/lib/cn'
import { formatKobo, koboToNairaInput, nairaToKobo, parsePercent } from '@/lib/money'
import { useBeneficiaryOptions, useWallets } from '@/features/destinations/api'
import { isTouch } from '@/lib/touch'
import { useAllRules, useCreateRule, useRuleSummary, useUpdateRule, type RuleInput } from './api'
import { allocationOf, checkAllocation } from './allocation'
import { ruleErrorMessage } from './errors'
import type { DestinationKind, RuleMethod, RuleSummary, SplitRule } from './types'

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a rule name').max(80, 'Use 80 characters or fewer'),
    priority: z
      .string()
      .regex(/^\d+$/, 'Enter a whole number')
      .refine((v) => Number(v) >= 1 && Number(v) <= 100, 'Priority must be between 1 and 100'),
    destinationType: z.enum(['wallet', 'beneficiary']),
    destinationId: z.string().min(1, 'Choose a destination'),
    method: z.enum(['fixed', 'percentage']),
    value: z.string(),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.method === 'fixed') {
      const kobo = nairaToKobo(v.value)
      if (kobo === null || kobo <= 0) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Enter an amount greater than ₦0' })
    } else {
      const pct = parsePercent(v.value)
      if (pct === null || pct <= 0) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Enter a percentage between 0.01 and 100' })
    }
  })
type Values = z.infer<typeof schema>

export interface RulePreset {
  kind: DestinationKind
  id: string
}

interface RuleFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a rule to edit it; leave out to create */
  rule?: SplitRule
  /** Pre-select a destination (used by "Create Rule" on wallets and beneficiaries) */
  preset?: RulePreset
}

export function RuleFormModal({ open, onOpenChange, rule, preset }: RuleFormModalProps) {
  // The server refuses to save a rule, even a paused one, until identity is verified.
  const locked = useIdentityLocked()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size={locked ? 'sm' : 'xl'}
      align={locked ? 'left' : 'center'}
      title={rule ? 'Edit Split Rule' : 'Create Split Rule'}
      description={locked ? undefined : 'Configure automatic distribution of incoming funds according to priority.'}
    >
      {open &&
        (locked ? (
          <VerifyFirst action={rule ? 'change split rules' : 'create split rules'} onClose={() => onOpenChange(false)} />
        ) : (
          <RuleFormLoader rule={rule} preset={preset} onClose={() => onOpenChange(false)} />
        ))}
    </Modal>
  )
}

/** Waits for everything the form needs (salary, existing rules, destinations) so defaults and checks are right from the first render. */
function RuleFormLoader({ rule, preset, onClose }: { rule?: SplitRule; preset?: RulePreset; onClose: () => void }) {
  const summary = useRuleSummary()
  const allRules = useAllRules()
  const wallets = useWallets()
  const beneficiaries = useBeneficiaryOptions()
  const queries = [summary, allRules, wallets, beneficiaries]
  const failed = queries.find((q) => q.isError)

  if (failed) return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => q.isError && void q.refetch())} />
  if (!summary.data || !allRules.data || !wallets.data || !beneficiaries.data) {
    return (
      <div role="status" aria-label="Loading rule form" className="flex flex-col gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-control sm:h-12" />
          </div>
        ))}
        <Skeleton className="h-11 w-full rounded-control sm:h-12" />
      </div>
    )
  }

  return (
    <RuleForm
      rule={rule}
      preset={preset}
      summary={summary.data}
      rules={allRules.data}
      wallets={wallets.data.map((w) => ({ id: w.id, name: w.name, note: `balance ${formatKobo(w.balance)}` }))}
      beneficiaries={beneficiaries.data.map((b) => ({ id: b.id, name: b.name }))}
      onClose={onClose}
    />
  )
}

interface Dest {
  id: string
  name: string
  /** Shown after the name in the list */
  note?: string
}

function RuleForm({
  rule,
  preset,
  summary: latestSummary,
  rules: latestRules,
  wallets,
  beneficiaries,
  onClose,
}: {
  rule?: SplitRule
  preset?: RulePreset
  summary: RuleSummary
  rules: SplitRule[]
  wallets: Dest[]
  beneficiaries: Dest[]
  onClose: () => void
}) {
  const toast = useToast()
  const create = useCreateRule()
  const update = useUpdateRule(rule?.id ?? '')
  const [formError, setFormError] = useState<string | null>(null)
  // Saving reloads the rules and totals before the dialog closes, and by then they count this very
  // rule. Check against what the form had when saving began, or it reports a clash with itself.
  const [held, setHeld] = useState<{ summary: RuleSummary; rules: SplitRule[] } | null>(null)
  const { summary, rules } = held ?? { summary: latestSummary, rules: latestRules }
  const baseline = summary.baselineSalary

  const nextPriority = Math.min(100, rules.reduce((max, r) => Math.max(max, r.priority), 0) + 1)
  const initialType: DestinationKind = rule?.destinationType ?? preset?.kind ?? 'wallet'
  const initialId = rule ? (rule.destinationType === 'wallet' ? rule.walletId : rule.beneficiaryId) : (preset?.id ?? '')

  const {
    register,
    control,
    setValue,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: rule?.name ?? '',
      priority: String(rule?.priority ?? nextPriority),
      destinationType: initialType,
      destinationId: initialId ?? '',
      method: rule?.method ?? 'percentage',
      value: rule ? (rule.method === 'fixed' ? koboToNairaInput(rule.value) : String(rule.value)) : '',
      active: rule ? rule.status === 'active' : true,
    },
  })

  const [type, method, value, active, destinationId] = useWatch({ control, name: ['destinationType', 'method', 'value', 'active', 'destinationId'] })

  // Destinations that already have a (different) rule cannot take a second one.
  const taken = new Set(rules.filter((r) => r.id !== rule?.id).flatMap((r) => [r.walletId, r.beneficiaryId].filter(Boolean) as string[]))
  const destinations = type === 'wallet' ? wallets : beneficiaries
  const options = destinations.map((d) => {
    const note = taken.has(d.id) ? 'already has a rule' : d.note
    return { value: d.id, label: note ? `${d.name} (${note})` : d.name, disabled: taken.has(d.id) }
  })

  // Live check against the salary.
  const parsed = method === 'fixed' ? nairaToKobo(value) : parsePercent(value)
  const allocation = parsed && parsed > 0 && baseline > 0 ? allocationOf(method, parsed, baseline) : null
  const ownCurrent = rule && rule.status === 'active' ? allocationOf(rule.method, rule.value, baseline) : 0
  const check = allocation === null ? null : checkAllocation({ baseline, totalAllocated: summary.totalAllocated, ownCurrent, allocation })
  const blocked = active && check !== null && !check.ok

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const amount = values.method === 'fixed' ? nairaToKobo(values.value) : parsePercent(values.value)
    if (amount === null) return
    if (values.active && baseline > 0) {
      const c = checkAllocation({ baseline, totalAllocated: summary.totalAllocated, ownCurrent, allocation: allocationOf(values.method, amount, baseline) })
      if (!c.ok) {
        setError('value', { message: `That is ${formatKobo(c.exceedsBy)} more than you have left to allocate.` })
        return
      }
    }
    const input: RuleInput = {
      name: values.name.trim(),
      priority: Number(values.priority),
      destinationType: values.destinationType,
      ...(values.destinationType === 'wallet' ? { walletId: values.destinationId } : { beneficiaryId: values.destinationId }),
      method: values.method,
      value: amount,
      status: values.active ? 'active' : 'paused',
    }
    setHeld({ summary, rules })
    try {
      if (rule) {
        await update.mutateAsync(input)
        toast.success('Rule updated.')
      } else {
        await create.mutateAsync(input)
        toast.success('Split rule activated.')
      }
      onClose()
    } catch (e) {
      setHeld(null)
      setFormError(ruleErrorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 max-sm:gap-2.5">
      <FormError message={formError} />

      <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-3 sm:grid-cols-[1fr_160px]">
        <Field label="Rule name" error={errors.name?.message} required>
          <Input placeholder="e.g. Rent savings" maxLength={80} autoFocus={!preset && !isTouch()} {...register('name')} />
        </Field>
        <Field label="Priority" error={errors.priority?.message} hint="Lower runs first">
          <Input inputMode="numeric" maxLength={3} {...register('priority')} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink-soft">Where should the money go?</legend>
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          {(
            [
              ['wallet', 'Move to Wallet', 'Budgets and savings goals', WalletIcon],
              ['beneficiary', 'Send to Beneficiary', 'External bank payout', Landmark],
            ] as const
          ).map(([val, title, body, Icon]) => (
            <label key={val} className="cursor-pointer">
              <input type="radio" value={val} className="peer sr-only" {...register('destinationType', { onChange: () => setValue('destinationId', '') })} />
              <span className="flex h-full items-center gap-3 rounded-control border border-line px-3 py-2.5 transition-colors hover:bg-gray-50 peer-checked:border-ink peer-focus-visible:outline-2 peer-focus-visible:outline-solid peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-700 peer-checked:[&>[data-mark]]:border-[6px] peer-checked:[&>[data-mark]]:border-ink">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gray-50 text-ink">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{title}</span>
                  <span className="block text-[13px] text-muted">{body}</span>
                </span>
                <span data-mark aria-hidden className="size-5 shrink-0 self-start rounded-full border border-gray-300 bg-surface transition-[border-width]" />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label={type === 'wallet' ? 'Wallet' : 'Beneficiary'} error={errors.destinationId?.message} required>
        {(a11y) => (
          <Controller
            control={control}
            name="destinationId"
            render={({ field }) => (
              <Select
                {...a11y}
                value={field.value}
                onValueChange={field.onChange}
                placeholder={options.length ? `Select ${type}` : `No ${type === 'wallet' ? 'wallets' : 'beneficiaries'} yet`}
                options={options}
              />
            )}
          />
        )}
      </Field>
      {options.length === 0 && (
        <p className="-mt-2 text-[13px] text-muted">Create a {type === 'wallet' ? 'wallet' : 'beneficiary'} on the Destinations page first.</p>
      )}
      {destinationId && taken.has(destinationId) && <p className="-mt-2 text-[13px] text-danger-ink">This destination already has a rule. Edit that rule instead.</p>}

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink-soft">Allocation method &amp; value</span>
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <Segmented<RuleMethod>
              label="Allocation method"
              value={field.value}
              onValueChange={(v) => {
                field.onChange(v)
                setValue('value', '')
              }}
              items={[
                { value: 'fixed', label: 'Fix Amount (₦)' },
                { value: 'percentage', label: 'Percentage (%)' },
              ]}
              className="w-full sm:w-auto [&>button]:flex-1"
            />
          )}
        />
      </div>

      <Field label={method === 'fixed' ? 'Amount per salary' : 'Percentage of salary'} error={errors.value?.message} required>
        {(a11y) => (
          <Controller
            control={control}
            name="value"
            render={({ field }) =>
              method === 'fixed' ? (
                <MoneyInput {...a11y} value={field.value} onValueChange={field.onChange} />
              ) : (
                <PercentInput {...a11y} value={field.value} onValueChange={field.onChange} />
              )
            }
          />
        )}
      </Field>

      <Preview baseline={baseline} allocation={allocation} check={check} active={active} method={method} value={parsed} />

      {rule && (
        <div className="flex items-center justify-between gap-4 rounded-control border border-line p-4">
          <div>
            <p className="text-sm font-medium">Rule is active</p>
            <p className="text-[13px] text-muted">Paused rules are skipped when your salary is split.</p>
          </div>
          <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Rule is active" />} />
        </div>
      )}

      <div className="-mx-4 flex flex-col-reverse gap-3 border-t border-line px-4 pt-3 sm:-mx-6 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:px-6 sm:pt-4">
        {rule && (
          <Button variant="outline" size="lg" onClick={onClose}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" loading={isSubmitting} disabled={blocked}>
          {rule ? 'Save changes' : 'Activate Split Rule'}
        </Button>
      </div>
    </form>
  )
}

function Preview({
  baseline,
  allocation,
  check,
  active,
  method,
  value,
}: {
  baseline: number
  allocation: number | null
  check: ReturnType<typeof checkAllocation> | null
  active: boolean
  method: RuleMethod
  value: number | null
}) {
  let tone: 'info' | 'ok' | 'bad' = 'info'
  let text: string
  if (baseline <= 0) {
    text = 'Add your monthly salary in settings to see how much this rule would move and what is left.'
  } else if (allocation === null || check === null) {
    text = `Your monthly salary baseline is ${formatKobo(baseline)}.`
  } else if (!active) {
    text = 'This rule is paused, so it does not count towards your salary until you activate it.'
  } else if (!check.ok) {
    tone = 'bad'
    text = `This is ${formatKobo(check.exceedsBy)} more than you have left to allocate (${formatKobo(Math.max(0, check.available))} available). Lower the value, or pause or edit another rule.`
  } else {
    tone = 'ok'
    text = `${method === 'percentage' && value !== null ? `${value}% is ` : 'This rule moves '}${formatKobo(allocation)} of each ${formatKobo(baseline)} salary. ${formatKobo(check.remainingAfter)} stays unallocated afterwards.`
  }
  const Icon = tone === 'bad' ? AlertTriangle : Info
  return (
    <p
      aria-live="polite"
      className={cn(
        // Plain information is a quiet line; only a result worth acting on gets a box.
        'flex items-start gap-2 text-[13px] leading-5',
        tone === 'bad' ? 'rounded-control bg-danger-tint px-3 py-2 text-danger-ink' : tone === 'ok' ? 'rounded-control bg-success-tint px-3 py-2 text-success-ink' : 'text-muted',
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{text}</span>
    </p>
  )
}
