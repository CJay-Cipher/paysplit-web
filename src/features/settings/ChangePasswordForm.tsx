import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, PasswordInput } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { ApiError, errorMessage } from '@/lib/api'
import { PasswordChecklist } from '@/features/auth/PasswordChecklist'
import { passwordSchema } from '@/features/auth/password'
import { useChangePassword } from './api'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'Your new password must be different from your current one' })
type Values = z.infer<typeof schema>

export function ChangePasswordForm({ onDone }: { onDone?: () => void }) {
  const toast = useToast()
  const change = useChangePassword()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } })
  const newPassword = useWatch({ control, name: 'newPassword' })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await change.mutateAsync(values)
      toast.success('Password changed.')
      reset()
      onDone?.()
    } catch (e) {
      setFormError(e instanceof ApiError && e.status === 401 ? 'Your current password is not correct.' : errorMessage(e))
    }
  })

  const field = (name: keyof Values, label: string, autoComplete: string) => (
    <Field label={label} error={errors[name]?.message} required>
      {(a11y) => (
        <Controller control={control} name={name} render={({ field: f }) => <PasswordInput {...a11y} autoComplete={autoComplete} value={f.value} onChange={f.onChange} onBlur={f.onBlur} />} />
      )}
    </Field>
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-[520px] flex-col gap-4">
      <FormError message={formError} />
      {field('currentPassword', 'Current password', 'current-password')}
      {field('newPassword', 'New password', 'new-password')}
      <PasswordChecklist value={newPassword} />
      {field('confirmPassword', 'Confirm new password', 'new-password')}
      <Button type="submit" size="lg" loading={isSubmitting} className="sm:self-start">
        Change password
      </Button>
    </form>
  )
}
