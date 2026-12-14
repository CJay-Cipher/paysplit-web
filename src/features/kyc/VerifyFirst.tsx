import { useEffect, useId, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/auth-context'
import { SecureShield } from './SecureShield'
import { kycState } from './status'

interface Props {
  /** What is closed to them, e.g. "add recipients" */
  action: string
  onClose: () => void
}

/** Stands in for a form the server would refuse until identity is verified. */
export function VerifyFirst({ action, onClose }: Props) {
  const navigate = useNavigate()
  const { onboarding, refresh } = useAuth()
  const pending = kycState(onboarding?.kycStatus) === 'pending_review'
  const textId = useId()
  const go = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    go.current?.focus()
    // The saved status may be old: an approval since then opens the form without a reload.
    void refresh()
  }, [refresh])

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-panel px-4 py-7 text-center sm:px-8">
        <span className="grid size-16 place-items-center rounded-full bg-primary-200 text-action-ink ring-8 ring-primary-100">
          <SecureShield mark={pending ? 'clock' : 'lock'} className="size-9" />
        </span>
        <h3 className="mt-2 font-display text-lg font-bold text-ink">{pending ? 'Your identity is being checked' : 'Verify your identity first'}</h3>
        <p id={textId} className="max-w-[40ch] text-sm leading-6 text-muted">
          {pending ? `You can ${action} as soon as it is approved. There is nothing else you need to do.` : `You cannot ${action} until you are verified. This helps keep your money safe.`}
        </p>
      </div>
      <div className="-mx-4 flex flex-col-reverse gap-3 border-t border-line px-4 pt-4 sm:-mx-6 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:px-6 sm:pt-5">
        <Button variant="outline" size="lg" onClick={onClose}>
          Not now
        </Button>
        <Button ref={go} size="lg" onClick={() => navigate('/kyc')} aria-describedby={textId}>
          {pending ? 'View verification status' : 'Go to verification'}
        </Button>
      </div>
    </div>
  )
}
