import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, PasswordInput } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { ApiError, errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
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

interface Props {
  onDone?: () => void
  /** Whose password is being changed */
  scope?: 'session' | 'admin'
  /** New and confirm side by side, as the admin design has them */
  wide?: boolean
}

export function ChangePasswordForm({ onDone, scope = 'session', wide }: Props) {
  const toast = useToast()
  const change = useChangePassword(scope)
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
    <form onSubmit={onSubmit} noValidate className={cn('flex flex-col gap-4', !wide && 'max-w-[520px]')}>
      <FormError message={formError} />
      {field('currentPassword', 'Current password', 'current-password')}
      <div className={cn('flex flex-col gap-4', wide && 'sm:grid sm:grid-cols-2 sm:items-start')}>
        {field('newPassword', 'New password', 'new-password')}
        <div className={cn(wide && 'sm:order-last sm:col-span-2')}>
          <PasswordChecklist value={newPassword} />
        </div>
        {field('confirmPassword', 'Confirm new password', 'new-password')}
      </div>
      <Button type="submit" size="lg" loading={isSubmitting} className="sm:self-start">
        Change password
      </Button>
    </form>
  )
}
