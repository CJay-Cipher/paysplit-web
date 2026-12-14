import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, PasswordInput } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { errorMessage } from '@/lib/api'
import { authApi } from './api'
import { useAuth } from './auth-context'
import { AuthCard } from './AuthLayout'
import { PasswordChecklist } from './PasswordChecklist'
import { setPasswordSchema } from './password'
import { signupFlow } from './flow'

type Values = z.infer<typeof setPasswordSchema>

export default function SetPasswordPage() {
  const { startSession } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(setPasswordSchema), defaultValues: { password: '', confirmPassword: '' } })
  const password = useWatch({ control, name: 'password' })

  const token = signupFlow.getSetupToken()
  if (!token) return <Navigate to={signupFlow.getEmail() ? '/signup/verify' : '/signup'} replace />

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const session = await authApi.setPassword(token, values)
      signupFlow.reset()
      startSession(session, false)
      navigate('/welcome', { replace: true })
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  return (
    <AuthCard title="Create your password" subtitle="You'll use it to sign in to Paysplit." step={{ current: 3, total: 3 }}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />
        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" placeholder="Create a password" {...register('password')} />
        </Field>
        <PasswordChecklist value={password} />
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput autoComplete="new-password" placeholder="Type it again" {...register('confirmPassword')} />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Continue
        </Button>
      </form>
    </AuthCard>
  )
}
