import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { SearchSelect } from '@/components/ui/SearchSelect'
import { Switch } from '@/components/ui/Switch'
import { useToast } from '@/components/ui/toast-context'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { cn } from '@/lib/cn'
import { ApiError, errorMessage } from '@/lib/api'
import { useBanks, useCategories, useCreateBeneficiary, useResolveAccount, useUpdateBeneficiary } from './api'
import type { Beneficiary } from './types'

const createSchema = z.object({
  bankCode: z.string().min(1, 'Choose a bank'),
  accountNumber: z.string().regex(/^\d{10}$/, 'Enter the 10-digit account number'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Use 100 characters or fewer'),
})
type CreateValues = z.infer<typeof createSchema>

const editSchema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Use 100 characters or fewer'),
})
type EditValues = z.infer<typeof editSchema>

/** A lookup can be refused for reasons that have nothing to do with the details typed, so say which. */
function lookupProblem(error: unknown): { text: string; canRetry?: boolean; wrongDetails?: boolean } {
  const unavailable = { text: 'Bank lookup is unavailable right now. Your details may be fine.', canRetry: true }
  if (!(error instanceof ApiError)) return unavailable
  if (error.code === 'ACCOUNT_NOT_FOUND') return { text: 'No account with this number at the chosen bank. Check both.', wrongDetails: true }
  if (error.code === 'UNKNOWN_BANK') return { text: 'We cannot look up accounts at this bank. Choose another one.', wrongDetails: true }
  if (error.isNetwork) return { text: error.message, canRetry: true }
  if (error.status === 429) return { text: 'Too many lookups. Wait a minute, then try again.', canRetry: true }
  if (error.isServer) return unavailable
  return { text: "We couldn't verify this account. Check the bank and number.", wrongDetails: true }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a beneficiary to edit it; leave out to add one */
  beneficiary?: Beneficiary
  /** Show a single "Save" button (no "Create Rule" shortcut). Used inside the setup wizard. */
  saveOnly?: boolean
}

export function BeneficiaryFormModal({ open, onOpenChange, beneficiary, saveOnly }: Props) {
  // a new recipient cannot be looked up until identity is verified; the dialog then only says so
  const blocked = useIdentityLocked() && !beneficiary
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size={blocked ? 'sm' : 'xl'}
      align={blocked ? 'left' : 'center'}
      title={beneficiary ? 'Edit Recipient' : 'Add Recipient'}
      description={beneficiary ? 'Bank details cannot be changed. Add a new recipient if the account changed.' : undefined}
    >
      {open && (beneficiary ? <EditForm beneficiary={beneficiary} onClose={() => onOpenChange(false)} /> : <CreateForm saveOnly={saveOnly} onClose={() => onOpenChange(false)} />)}
    </Modal>
  )
}

function CreateForm({ saveOnly, onClose }: { saveOnly?: boolean; onClose: () => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const banks = useBanks()
  const categories = useCategories()
  const create = useCreateBeneficiary()
  const [formError, setFormError] = useState<string | null>(null)
  const [after, setAfter] = useState<'save' | 'rule'>('save')

  const {
    register,
    control,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { bankCode: '', accountNumber: '', categoryId: '', narration: '' } })

  const [bankCode, accountNumber] = useWatch({ control, name: ['bankCode', 'accountNumber'] })
  const resolved = useResolveAccount(bankCode, accountNumber)
  const checking = resolved.isFetching
  const verified = resolved.isSuccess
  const problem = resolved.isError ? lookupProblem(resolved.error) : null

  // Unverified accounts cannot look anyone up, so there is nothing to fill in. The server's refusal counts too.
  const unverified = useIdentityLocked()
  const refused = resolved.error instanceof ApiError && resolved.error.code === 'KYC_REQUIRED'
  const locked = refused || unverified

  const onSubmit = handleSubmit(async (values) => {
    if (!verified) return
    setFormError(null)
    try {
      const created = await create.mutateAsync({ ...values, narration: values.narration.trim() || undefined })
      toast.success(`${resolved.data} added.`)
      onClose()
      if (after === 'rule') navigate(`/split-rules?new=beneficiary&id=${encodeURIComponent(created.id)}`)
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  if (locked) return <VerifyFirst action="add recipients" onClose={onClose} />

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field label="Bank" error={errors.bankCode?.message} required>
        {(a11y) => (
          <Controller
            control={control}
            name="bankCode"
            render={({ field }) => (
              <SearchSelect
                {...a11y}
                value={field.value}
                onValueChange={field.onChange}
                loading={banks.isPending}
                placeholder="Search for a bank"
                options={(banks.data ?? []).map((b) => ({ value: b.code, label: b.name }))}
              />
            )}
          />
        )}
      </Field>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Field label="Account number" error={errors.accountNumber?.message} required>
            <Input
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="10-digit account number"
              {...register('accountNumber', { onChange: (e) => (e.target.value = e.target.value.replace(/\D/g, '')) })}
            />
          </Field>
          {/* The account holder's name, as the bank returns it. */}
          <div aria-live="polite" className="text-sm empty:hidden">
            {checking && (
              <span className="inline-flex items-center gap-2 text-muted">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Verifying account…
              </span>
            )}
            {!checking && verified && (
              <span className="inline-flex items-center gap-2 font-medium text-success-ink">
                <CheckCircle2 className="size-4" aria-hidden /> {resolved.data}
              </span>
            )}
            {!checking && problem && (
              <span className={cn('flex items-start gap-2', problem.wrongDetails ? 'text-danger-ink' : 'text-warning-ink')}>
                <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {problem.text}
                  {problem.canRetry && (
                    <button
                      type="button"
                      className="ml-1 inline-block py-0.5 font-semibold text-action-ink underline underline-offset-2"
                      onClick={() => {
                        // This button goes away while checking, so keep keyboard focus in the field.
                        setFocus('accountNumber')
                        void resolved.refetch()
                      }}
                    >
                      Try again
                    </button>
                  )}
                </span>
              </span>
            )}
          </div>
        </div>
        <Field label="Category" error={errors.categoryId?.message} required>
          {(a11y) => (
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select
                  {...a11y}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder={categories.isPending ? 'Loading…' : 'Select category'}
                  options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
                />
              )}
            />
          )}
        </Field>
      </div>
      <Field label="Narration" error={errors.narration?.message} optionalLabel hint="Shown on the transfer, for example “Rent for March”.">
        <Input maxLength={100} placeholder="What is this for?" {...register('narration')} />
      </Field>
      <div className="-mx-4 mt-2 flex flex-col-reverse gap-3 border-t border-line px-4 pt-4 sm:-mx-6 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:px-6 sm:pt-5">
        {saveOnly ? (
          <Button type="submit" size="lg" disabled={!verified || isSubmitting} loading={isSubmitting}>
            Save recipient
          </Button>
        ) : (
          <>
            <Button type="submit" variant="outline" size="lg" disabled={!verified || isSubmitting} loading={isSubmitting && after === 'save'} onClick={() => setAfter('save')}>
              Save
            </Button>
            <Button type="submit" size="lg" disabled={!verified || isSubmitting} loading={isSubmitting && after === 'rule'} onClick={() => setAfter('rule')}>
              Create Rule
            </Button>
          </>
        )}
      </div>
    </form>
  )
}

function EditForm({ beneficiary, onClose }: { beneficiary: Beneficiary; onClose: () => void }) {
  const toast = useToast()
  const categories = useCategories()
  const update = useUpdateBeneficiary(beneficiary.id)
  const [paused, setPaused] = useState(beneficiary.status === 'paused')
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { categoryId: beneficiary.categoryId ?? '', narration: beneficiary.narration ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await update.mutateAsync({ categoryId: values.categoryId, narration: values.narration.trim(), status: paused ? 'paused' : 'active' })
      toast.success('Recipient updated.')
      onClose()
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <dl className="grid gap-3 rounded-control bg-panel p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-[13px] text-muted">Account name</dt>
          <dd className="font-medium">{beneficiary.name}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted">Bank</dt>
          <dd className="font-medium">{beneficiary.bankName ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted">Account number</dt>
          <dd className="font-medium">{beneficiary.accountNumber ?? '—'}</dd>
        </div>
      </dl>
      <Field label="Category" error={errors.categoryId?.message} required>
        {(a11y) => (
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Select
                {...a11y}
                value={field.value}
                onValueChange={field.onChange}
                placeholder={categories.isPending ? 'Loading…' : 'Select category'}
                options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
          />
        )}
      </Field>
      <Field label="Narration" error={errors.narration?.message} optionalLabel>
        <Input maxLength={100} {...register('narration')} />
      </Field>
      <div className="flex items-center justify-between gap-4 rounded-control border border-line p-4">
        <div>
          <p className="text-sm font-medium">Pause this recipient</p>
          <p className="text-[13px] text-muted">Paused recipients are skipped when your salary is split.</p>
        </div>
        <Switch checked={paused} onCheckedChange={setPaused} label="Pause this recipient" />
      </div>
      <div className="-mx-4 mt-2 flex flex-col-reverse gap-3 border-t border-line px-4 pt-4 sm:-mx-6 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:px-6 sm:pt-5">
        <Button variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={isSubmitting}>
          Save changes
        </Button>
      </div>
    </form>
  )
}
