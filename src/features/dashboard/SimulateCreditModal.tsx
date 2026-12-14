import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useToast } from '@/components/ui/toast-context'
import { formatKobo, nairaToKobo } from '@/lib/money'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { isTouch } from '@/lib/touch'
import { useSimulateCredit } from './api'
import { simulateError } from './errors'
import { toCreditSplit } from './normalize'

const schema = z.object({
  amount: z.string().refine((v) => {
    const kobo = nairaToKobo(v)
    return kobo !== null && kobo > 0
  }, 'Enter an amount greater than ₦0'),
  senderName: z.string().trim().min(1, 'Enter a sender name').max(120, 'Use 120 characters or fewer'),
  narration: z.string().trim().max(100, 'Use 100 characters or fewer'),
})
type Values = z.infer<typeof schema>

/** Demo only. Pretends an employer paid into the salary account so the whole flow can be shown. */
export function SimulateCreditModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const locked = useIdentityLocked()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size={locked ? 'sm' : 'md'}
      align="left"
      title="Simulate salary credit"
      description={locked ? undefined : 'Demo tool: adds money to your salary account as if your employer had paid you. Nothing real moves.'}
    >
      {open && (locked ? <VerifyFirst action="add a demo credit" onClose={() => onOpenChange(false)} /> : <SimulateForm onClose={() => onOpenChange(false)} />)}
    </Modal>
  )
}

function SimulateForm({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const simulate = useSimulateCredit()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { amount: '', senderName: 'Demo Employer Ltd', narration: 'Salary' } })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const amount = nairaToKobo(values.amount) ?? 0
    try {
      const split = toCreditSplit(await simulate.mutateAsync({ amount, senderName: values.senderName.trim(), narration: values.narration.trim() || 'Salary' }))
      const credited = `${formatKobo(amount)} credited`
      toast.success(split === 'split' ? `${credited} and split by your rules.` : split === 'skipped' ? `${credited}. Your split ran, but some rules were skipped.` : `${credited} to your salary account.`)
      onClose()
    } catch (e) {
      setFormError(simulateError(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field label="Amount" error={errors.amount?.message} required>
        {(a11y) => <Controller control={control} name="amount" render={({ field }) => <MoneyInput {...a11y} value={field.value} onValueChange={field.onChange} autoFocus={!isTouch()} />} />}
      </Field>
      <Field label="Sender name" error={errors.senderName?.message} required>
        <Input maxLength={120} {...register('senderName')} />
      </Field>
      <Field label="Narration" error={errors.narration?.message} optionalLabel>
        <Input maxLength={100} {...register('narration')} />
      </Field>
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={isSubmitting}>
          Add credit
        </Button>
      </div>
    </form>
  )
}
