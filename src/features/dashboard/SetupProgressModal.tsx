import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { Onboarding } from '@/features/auth/schemas'
import { ProgressRing } from './ProgressRing'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onboarding: Onboarding | null
  onOpenWizard: () => void
}

function Row({ title, done, action }: { title: string; done: boolean; action: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-[1rem] border border-line px-4 py-3.5">
      <span className="flex items-center gap-3">
        <span className={done ? 'grid size-7 place-items-center rounded-full bg-success-tint text-success-ink' : 'grid size-7 place-items-center rounded-full border-2 border-gray-200'}>
          {done && <Check className="size-4" aria-hidden />}
        </span>
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="sr-only">{done ? 'Done' : 'Not done yet'}</span>
      </span>
      {action}
    </li>
  )
}

export function SetupProgressModal({ open, onOpenChange, onboarding, onOpenWizard }: Props) {
  const progress = onboarding?.progress
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="md" title="Complete your account setup" description="A few quick steps unlock automatic salary splitting.">
      <div className="flex justify-center py-1">
        <ProgressRing percent={progress?.percent ?? 0} label="Account setup progress" />
      </div>
      <ul className="mt-5 flex flex-col gap-2.5">
        <Row title="Signup Account" done={Boolean(progress?.signupCompleted)} action={<span className="text-[13px] text-success-ink">Done</span>} />
        <Row
          title="Complete KYC"
          done={Boolean(progress?.kycCompleted)}
          action={
            progress?.kycCompleted ? (
              <span className="text-[13px] text-success-ink">Done</span>
            ) : (
              <Link to="/kyc" onClick={() => onOpenChange(false)} className="rounded-full bg-primary-50 px-3.5 py-1.5 text-[13px] font-medium text-action-ink hover:bg-primary-100">
                Start
              </Link>
            )
          }
        />
        <Row
          title="Setup Checklist"
          done={Boolean(progress?.setupCompleted)}
          action={
            progress?.setupCompleted ? (
              <span className="text-[13px] text-success-ink">Done</span>
            ) : (
              <Button
                size="sm"
                variant="soft"
                onClick={() => {
                  onOpenChange(false)
                  onOpenWizard()
                }}
              >
                {onboarding?.setupChecklist.salaryDateSet ? 'Continue' : 'Start'}
              </Button>
            )
          }
        />
      </ul>
    </Modal>
  )
}
