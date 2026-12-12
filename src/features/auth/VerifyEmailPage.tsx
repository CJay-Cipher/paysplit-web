import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { authApi } from './api'
import { AuthCard, AuthLayout } from './AuthLayout'
import { OtpInput } from './OtpInput'
import { signupFlow } from './flow'

export default function VerifyEmailPage() {
  const email = signupFlow.getEmail()
  const navigate = useNavigate()
  const toast = useToast()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(30)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  if (!email) return <Navigate to="/signup" replace />

  const verify = async (value = code) => {
    if (value.length !== 6) {
      setError('Enter the 6-digit code we emailed you.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await authApi.verifyEmail({ email, code: value })
      signupFlow.setSetupToken(res.setupToken)
      navigate('/signup/password', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  const resend = async () => {
    setResending(true)
    setError(null)
    try {
      const res = await authApi.resendCode({ email })
      setCooldown(res.resendAvailableInSeconds ?? 30)
      toast.success('A new code is on its way.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard
        title="Please check your email"
        subtitle={
          <>
            We sent a 6-digit code to <strong className="font-medium text-ink">{email}</strong>.
          </>
        }
        footer={
          <Link to="/signup" className="font-medium text-action-ink hover:underline">
            Use a different email
          </Link>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void verify()
          }}
          className="flex flex-col gap-5"
        >
          <FormError message={error} />
          <OtpInput
            value={code}
            disabled={busy}
            invalid={Boolean(error)}
            onChange={(v) => {
              setCode(v)
              if (v.length === 6) void verify(v)
            }}
          />
          <p className="text-center text-sm text-muted">
            Didn&apos;t get it?{' '}
            {cooldown > 0 ? (
              <span aria-live="polite">Resend in {cooldown}s</span>
            ) : (
              <button type="button" onClick={resend} disabled={resending} className="font-medium text-action-ink hover:underline disabled:opacity-60">
                Click to resend
              </button>
            )}
          </p>
          <Button type="submit" size="lg" fullWidth loading={busy}>
            Verify email
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
