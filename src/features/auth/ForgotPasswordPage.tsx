import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field, Input, PasswordInput } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { authApi } from './api'
import { AuthCard } from './AuthLayout'
import { OtpInput } from './OtpInput'
import { PasswordChecklist } from './PasswordChecklist'
import { passwordSchema } from './password'

type Step = 'email' | 'code' | 'password'
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

/** Three small steps on one route: email → 6-digit code → new password. */
export default function ForgotPasswordPage({ loginPath = '/login', closeTo = '/' }: { loginPath?: string; closeTo?: string | null }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setFormError(null)
    try {
      await task()
    } catch (e) {
      setFormError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const submitEmail = () => {
    if (!emailOk(email.trim())) return setFieldError('Enter a valid email address')
    setFieldError(null)
    void run(async () => {
      await authApi.forgotPassword({ email: email.trim() })
      setStep('code')
    })
  }

  const submitCode = (value = code) => {
    if (value.length !== 6) return setFormError('Enter the 6-digit code we emailed you.')
    void run(async () => {
      await authApi.verifyResetCode({ email: email.trim(), code: value })
      setStep('password')
    })
  }

  const submitPassword = () => {
    const parsed = passwordSchema.safeParse(password)
    if (!parsed.success) return setFieldError(parsed.error.issues[0]?.message ?? 'Invalid password')
    if (password !== confirm) return setFieldError('Passwords do not match')
    setFieldError(null)
    void run(async () => {
      await authApi.resetPassword({ email: email.trim(), newPassword: password })
      toast.success('Password updated. Sign in with your new password.')
      navigate(loginPath, { replace: true })
    })
  }

  const titles: Record<Step, [string, string]> = {
    email: ['Forgot password?', "Enter your email and we'll send you a 6-digit code."],
    code: ['Check your email', `Enter the code we sent to ${email.trim()}.`],
    password: ['Set a new password', 'Choose something you have not used before.'],
  }

  return (
    <AuthCard
      title={titles[step][0]}
      closeTo={closeTo ?? undefined}
      step={{ current: step === 'email' ? 1 : step === 'code' ? 2 : 3, total: 3 }}
      subtitle={titles[step][1]}
      footer={
        <Link to={loginPath} className="font-medium text-action-ink hover:underline">
          Back to log in
        </Link>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (step === 'email') submitEmail()
          else if (step === 'code') submitCode()
          else submitPassword()
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={formError} />
        <div key={step} className="tab-enter flex flex-col gap-4">
          {step === 'email' && (
            <Field label="Email" error={fieldError ?? undefined}>
              <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. ada@example.com" />
            </Field>
          )}
          {step === 'code' && (
            <>
              <OtpInput
                value={code}
                disabled={busy}
                invalid={Boolean(formError)}
                onChange={(v) => {
                  setCode(v)
                  if (v.length === 6) submitCode(v)
                }}
              />
              <button type="button" className="text-sm font-medium text-action-ink hover:underline" onClick={() => void run(async () => {
                await authApi.forgotPassword({ email: email.trim() })
                toast.success('A new code is on its way.')
              })}>
                Send the code again
              </button>
            </>
          )}
          {step === 'password' && (
            <>
              <Field label="New password" error={fieldError && fieldError !== 'Passwords do not match' ? fieldError : undefined}>
                <PasswordInput autoComplete="new-password" placeholder="Create a new password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <PasswordChecklist value={password} />
              <Field label="Confirm new password" error={fieldError === 'Passwords do not match' ? fieldError : undefined}>
                <PasswordInput autoComplete="new-password" placeholder="Type it again" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
            </>
          )}
        </div>
        <Button type="submit" size="lg" fullWidth loading={busy}>
          {step === 'email' ? 'Send code' : step === 'code' ? 'Verify code' : 'Update password'}
        </Button>
      </form>
    </AuthCard>
  )
}
