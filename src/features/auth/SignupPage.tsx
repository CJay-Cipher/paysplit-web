import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { errorMessage } from '@/lib/api'
import { authApi } from './api'
import { AuthCard, AuthLayout } from './AuthLayout'
import { signupFlow } from './flow'

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(60),
  lastName: z.string().trim().min(1, 'Enter your last name').max(60),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
})
type Values = z.infer<typeof schema>

export default function SignupPage() {
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { firstName: '', lastName: '', email: '' } })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await authApi.signup(values)
      signupFlow.setEmail(values.email)
      navigate('/signup/verify')
    } catch (error) {
      setFormError(errorMessage(error))
    }
  })

  return (
    <AuthLayout>
      <AuthCard
        title="Create an account"
        subtitle="Start automating your salary in a few minutes."
        footer={
          <>
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-action-ink hover:underline">
              Log in
            </Link>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" error={errors.firstName?.message}>
              <Input autoComplete="given-name" placeholder="Paul" {...register('firstName')} />
            </Field>
            <Field label="Last name" error={errors.lastName?.message}>
              <Input autoComplete="family-name" placeholder="Clarke" {...register('lastName')} />
            </Field>
          </div>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
          </Field>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Create account
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
