import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { FormError } from '@/components/ui/Feedback'
import { Field, Input, PasswordInput } from '@/components/ui/Field'
import { AuthCard } from '@/features/auth/AuthLayout'
import { errorMessage } from '@/lib/api'
import { adminAuthApi } from './api'
import { useAdminAuth } from './auth-context'

const schema = z.object({
  email: z.string().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
type Values = z.infer<typeof schema>

export default function AdminLoginPage() {
  const { startSession } = useAdminAuth()
  const navigate = useNavigate()
  const state = useLocation().state as { from?: string; expired?: boolean; denied?: boolean } | null
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '', rememberMe: false } })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const token = await adminAuthApi.login(values)
      startSession(token, values.rememberMe)
      // Back to the admin page they were after, never to anywhere outside the dashboard.
      navigate(state?.from?.startsWith('/admin/') ? state.from : '/admin/overview', { replace: true })
    } catch (error) {
      setFormError(errorMessage(error))
    }
  })

  return (
    <AuthCard
      title="Welcome back!"
      subtitle="Log in to the admin dashboard."
      footer={
        <Link to="/login" className="mx-auto block w-fit text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline">
          Sign in as user
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {state?.expired && <FormError message="Your session has ended. Please sign in again." />}
        {state?.denied && <FormError message="That account doesn't have admin access." />}
        <FormError message={formError} />
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="username" placeholder="e.g. admin@example.com" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" placeholder="Enter your password" {...register('password')} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Checkbox label="Remember for 30 days" {...register('rememberMe')} />
          <Link to="/admin/forgot-password" className="font-medium text-action-ink hover:underline">
            Forgot password
          </Link>
        </div>
        <div className="border-t border-line pt-4">
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Log in
          </Button>
        </div>
      </form>
    </AuthCard>
  )
}
