import { useEffect, useId, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/cn'
import { SecureShield } from './SecureShield'
import { kycState } from './status'

interface Props {
  /** What is closed to them, e.g. "add recipients" */
  action: string
  onClose: () => void
  /** A note inside a screen that stays open (a setup step), instead of the body of a dialog. */
  inline?: boolean
}

/** Stands in for a form the server would refuse until identity is verified. */
export function VerifyFirst({ action, onClose, inline }: Props) {
  const navigate = useNavigate()
  const { onboarding, refresh } = useAuth()
  const pending = kycState(onboarding?.kycStatus) === 'pending_review'
  const textId = useId()
  const go = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!inline) go.current?.focus()
    // The saved status may be old: an approval since then opens the form without a reload.
    void refresh()
  }, [refresh, inline])

  const goButton = (
    <Button ref={go} size={inline ? 'sm' : 'md'} className={cn('whitespace-nowrap', inline && 'mt-3')} onClick={() => navigate('/kyc')} aria-describedby={textId}>
      {pending ? 'View verification status' : 'Go to verification'}
    </Button>
  )

  return (
    <div className="flex flex-col gap-5">
      <div className={cn('flex items-start gap-3.5', inline && 'rounded-[1.25rem] bg-panel p-4')}>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-100 text-action-ink">
          <SecureShield mark={pending ? 'clock' : 'lock'} className="size-6" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-5 text-ink">{pending ? 'Your identity is being checked' : 'Verify your identity first'}</h3>
          <p id={textId} className="mt-1 text-[13px] leading-5 text-muted">
            {pending ? `You can ${action} as soon as it is approved. There is nothing else you need to do.` : `You cannot ${action} until you are verified. This helps keep your money safe.`}
          </p>
          {inline && goButton}
        </div>
      </div>
      {!inline && (
        <div className="flex flex-wrap justify-end gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
          <Button variant="outline" onClick={onClose}>
            Not now
          </Button>
          {goButton}
        </div>
      )}
    </div>
  )
}
