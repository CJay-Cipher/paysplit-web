import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/toast-context'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { errorMessage } from '@/lib/api'
import { koboToNairaInput, nairaToKobo } from '@/lib/money'
import { Checkbox } from '@/components/ui/Checkbox'
import { isTouch } from '@/lib/touch'
import { useAccentColors, useCategories, useCreateWallet, useUpdateWallet, type WalletInput } from './api'
import type { Wallet } from './types'

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a wallet name').max(60, 'Use 60 characters or fewer'),
    categoryId: z.string().min(1, 'Choose a category'),
    accentColor: z.string().min(1, 'Choose a colour'),
    noTarget: z.boolean(),
    target: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.noTarget) return
    const kobo = nairaToKobo(v.target)
    if (kobo === null || kobo <= 0) ctx.addIssue({ code: 'custom', path: ['target'], message: 'Enter a target greater than ₦0, or tick "No targeted amount"' })
  })
type Values = z.infer<typeof schema>

interface WalletFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a wallet to edit it; leave out to create */
  wallet?: Wallet
  /** Show a single "Save" button (no "Create Rule" shortcut). Used inside the setup wizard. */
  saveOnly?: boolean
}

export function WalletFormModal({ open, onOpenChange, wallet, saveOnly }: WalletFormModalProps) {
  // Remount the form each time the dialog opens so it always starts from the right values.
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={wallet ? 'Edit Wallet' : 'Create New Wallet'}
    >
      {open && <WalletForm wallet={wallet} saveOnly={saveOnly} onClose={() => onOpenChange(false)} />}
    </Modal>
  )
}

function WalletForm({ wallet, saveOnly, onClose }: { wallet?: Wallet; saveOnly?: boolean; onClose: () => void }) {
  const toast = useToast()
  const rulesLocked = useIdentityLocked()
  const navigate = useNavigate()
  const categories = useCategories()
  const accents = useAccentColors()
  const create = useCreateWallet()
  const update = useUpdateWallet(wallet?.id ?? '')
  const [formError, setFormError] = useState<string | null>(null)
  const [after, setAfter] = useState<'save' | 'rule'>('save')

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: wallet?.name ?? '',
      categoryId: wallet?.categoryId ?? '',
      accentColor: wallet?.accent ?? 'blue',
      noTarget: wallet ? wallet.target === null : false,
      target: wallet?.target ? koboToNairaInput(wallet.target) : '',
    },
  })
  const noTarget = useWatch({ control, name: 'noTarget' })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const input: WalletInput = {
      name: values.name.trim(),
      categoryId: values.categoryId,
      accentColor: values.accentColor,
      targetAmount: values.noTarget ? null : nairaToKobo(values.target),
    }
    try {
      if (wallet) {
        await update.mutateAsync(input)
        toast.success('Wallet updated.')
        onClose()
      } else {
        const created = await create.mutateAsync(input)
        toast.success(`${created.name} created.`)
        onClose()
        if (after === 'rule') navigate(`/split-rules?new=wallet&id=${encodeURIComponent(created.id)}`)
      }
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field label="Wallet name" error={errors.name?.message} required>
          <Input placeholder="e.g. Emergency fund" maxLength={60} autoFocus={!isTouch()} {...register('name')} />
        </Field>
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
        <div className="flex flex-col gap-2">
          <Field label="Budget target" error={errors.target?.message}>
            {(a11y) => (
              <Controller control={control} name="target" render={({ field }) => <MoneyInput {...a11y} value={field.value} onValueChange={field.onChange} disabled={noTarget} />} />
            )}
          </Field>
          <Checkbox label="No targeted amount" {...register('noTarget')} />
        </div>
        <Field label="Accent colour" error={errors.accentColor?.message}>
          {(a11y) => (
            <Controller
              control={control}
              name="accentColor"
              render={({ field }) => (
                <Select
                  {...a11y}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={(accents.data ?? []).map((a) => ({ value: a.key, label: a.key[0].toUpperCase() + a.key.slice(1), swatch: a.hex }))}
                />
              )}
            />
          )}
        </Field>
      </div>

      <div className="-mx-4 mt-2 flex flex-col-reverse gap-3 border-t border-line px-4 pt-4 sm:-mx-6 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:px-6 sm:pt-5">
        {wallet ? (
          <>
            <Button variant="outline" size="lg" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="lg" loading={isSubmitting}>
              Save changes
            </Button>
          </>
        ) : saveOnly || rulesLocked ? (
          <Button type="submit" size="lg" loading={isSubmitting}>
            Save wallet
          </Button>
        ) : (
          <>
            <Button type="submit" variant="outline" size="lg" loading={isSubmitting && after === 'save'} disabled={isSubmitting} onClick={() => setAfter('save')}>
              Save wallet
            </Button>
            <Button type="submit" size="lg" loading={isSubmitting && after === 'rule'} disabled={isSubmitting} onClick={() => setAfter('rule')}>
              Save and add rule
            </Button>
          </>
        )}
      </div>
    </form>
  )
}
