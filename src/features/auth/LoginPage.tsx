import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input, PasswordInput } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { ApiError, errorMessage } from '@/lib/api'
import { authApi } from './api'
import { Checkbox } from '@/components/ui/Checkbox'
import { useAuth } from './auth-context'
import { AuthCard } from './AuthLayout'
import { signupFlow } from './flow'

const schema = z.object({
  email: z.string().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
type Values = z.infer<typeof schema>

export default function LoginPage() {
  const { startSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const expired = (location.state as { expired?: boolean } | null)?.expired
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: signupFlow.getEmail(), password: '', rememberMe: false } })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const session = await authApi.login(values)
      startSession(session, values.rememberMe)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ACCOUNT_SETUP_INCOMPLETE') {
        signupFlow.setEmail(values.email)
        navigate('/signup/verify', { replace: true })
        return
      }
      setFormError(errorMessage(error))
    }
  })

  return (
    <AuthCard
      title="Welcome back!"
      closeTo="/"
      subtitle="Log in to see your salary partitions."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-medium text-action-ink underline-offset-2 hover:underline">
            Create one
          </Link>
          <Link to="/admin/login" className="mx-auto mt-3 block w-fit text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline">
            Sign in as admin
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {expired && <FormError message="Your session has ended. Please sign in again." />}
        <FormError message={formError} />
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" placeholder="e.g. ada@example.com" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" placeholder="Enter your password" {...register('password')} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Checkbox label="Remember for 30 days" {...register('rememberMe')} />
          <Link to="/forgot-password" className="font-medium text-action-ink hover:underline">
            Forgot password
          </Link>
        </div>
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Log in
        </Button>
      </form>
    </AuthCard>
  )
}
