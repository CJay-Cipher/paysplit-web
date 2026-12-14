import { CircleCheck } from 'lucide-react'
import { useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { Onboarding } from '@/features/auth/schemas'
import { kycState, type KycState } from '@/features/kyc/status'
import { ProgressRing } from './ProgressRing'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onboarding: Onboarding | null
  onOpenWizard: () => void
}

/** What the verification step says and offers, by where the check stands. */
const KYC_STEP: Partial<Record<KycState, { body: string; action: string }>> = {
  in_progress: { body: 'Finish the verification you started', action: 'Continue' },
  action_required: { body: 'We need a little more from you', action: 'Continue' },
  pending_review: { body: 'We are checking your identity', action: 'View' },
  rejected: { body: 'Your last check did not pass', action: 'Try again' },
  reverify: { body: 'Please verify your identity again', action: 'Start' },
}
const KYC_NEW = { body: 'Verify using a government-issued ID', action: 'Start' }

function Row({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  const titleId = useId()
  return (
    <li className="flex items-center justify-between gap-3 rounded-[1rem] border border-line px-4 py-3.5">
      <div className="min-w-0">
        <p id={titleId} className="text-[15px] font-semibold leading-5 text-ink">
          {title}
        </p>
        <p className="mt-1 text-[13px] leading-5 text-muted">{body}</p>
      </div>
      {action ? (
        <Button size="sm" className="shrink-0 whitespace-nowrap" onClick={onAction} aria-describedby={titleId}>
          {action}
        </Button>
      ) : (
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-[13px] text-muted">
          <CircleCheck className="size-4 text-success-ink" aria-hidden /> Done
        </span>
      )}
    </li>
  )
}

export function SetupProgressModal({ open, onOpenChange, onboarding, onOpenWizard }: Props) {
  const navigate = useNavigate()
  const progress = onboarding?.progress
  const kyc = KYC_STEP[kycState(onboarding?.kycStatus)] ?? KYC_NEW

  const verify = () => {
    onOpenChange(false)
    navigate('/kyc')
  }
  const setUp = () => {
    onOpenChange(false)
    onOpenWizard()
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="md" align="left" title="Complete your account setup">
      <div className="-mt-2 flex items-center justify-between gap-4">
        <p className="max-w-[34ch] text-sm leading-6 text-muted">
          {progress?.kycCompleted
            ? 'Finish the last steps to unlock automatic salary splitting.'
            : 'Verify your account to upgrade to Tier 2, unlock splitting and get a dedicated account number.'}
        </p>
        <ProgressRing percent={progress?.percent ?? 0} size={88} label="Account setup progress" />
      </div>
      <ul className="mt-5 flex flex-col gap-2.5">
        <Row title="Signup Account" body="Create your Paysplit account" />
        <Row
          title="Complete KYC"
          body={progress?.kycCompleted ? 'Your identity is verified' : kyc.body}
          action={progress?.kycCompleted ? undefined : kyc.action}
          onAction={verify}
        />
        <Row
          title="Setup Checklist"
          body="Add salary source and set your first rule"
          action={progress?.setupCompleted ? undefined : onboarding?.setupChecklist.salaryDateSet ? 'Continue' : 'Start'}
          onAction={setUp}
        />
      </ul>
    </Modal>
  )
}
