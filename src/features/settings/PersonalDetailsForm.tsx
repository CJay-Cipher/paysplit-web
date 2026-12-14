import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { useUpdateProfile, type ProfileInput } from './api'
import type { Profile } from './types'

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(60, 'Use 60 characters or fewer'),
  lastName: z.string().trim().min(1, 'Enter your last name').max(60, 'Use 60 characters or fewer'),
  phoneNumber: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\+?\d{10,15}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid phone number, for example 08012345678 or +2348012345678'),
})
type Values = z.infer<typeof schema>

export function PersonalDetailsForm({ profile }: { profile: Profile }) {
  const toast = useToast()
  const update = useUpdateProfile()
  const [formError, setFormError] = useState<string | null>(null)
  const locked = profile.namesLocked
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: profile.firstName, lastName: profile.lastName, phoneNumber: profile.phoneNumber ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const body: ProfileInput = {}
    if (!locked) {
      body.firstName = values.firstName.trim()
      body.lastName = values.lastName.trim()
    }
    const phone = values.phoneNumber.replace(/[\s-]/g, '')
    if (phone) body.phoneNumber = phone
    try {
      await update.mutateAsync(body)
      toast.success('Personal details saved.')
      reset(values)
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message} required>
          <Input autoComplete="given-name" disabled={locked} {...register('firstName')} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message} required>
          <Input autoComplete="family-name" disabled={locked} {...register('lastName')} />
        </Field>
      </div>
      {locked && (
        <p className="-mt-1 flex items-center gap-2 text-[13px] text-muted">
          <Lock className="size-3.5" aria-hidden /> Your name is locked because it was verified against your ID.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email address" hint="Contact support to change your email.">
          <Input value={profile.email} readOnly disabled autoComplete="email" />
        </Field>
        <Field label="Phone number" error={errors.phoneNumber?.message} optionalLabel>
          <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 08012345678" {...register('phoneNumber')} />
        </Field>
      </div>
      <Button type="submit" size="lg" loading={isSubmitting} disabled={!isDirty} className="sm:self-end">
        Save changes
      </Button>
    </form>
  )
}
