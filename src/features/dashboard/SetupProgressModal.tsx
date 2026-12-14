import { Banknote, ListChecks, PiggyBank, ShieldCheck, Split, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { Onboarding } from '@/features/auth/schemas'
import { kycState, type KycState } from '@/features/kyc/status'
import { cn } from '@/lib/cn'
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

interface StepProps {
  icon: LucideIcon
  title: string
  body: string
  /** done, the one to do now, or one that comes after it */
  state: 'done' | 'current' | 'next'
  action?: string
  onAction?: () => void
  last?: boolean
  children?: ReactNode
}

/** One stop on the line: a marker, what it is, and its button under the words. */
function Step({ icon: Icon, title, body, state, action, onAction, last, children }: StepProps) {
  const titleId = useId()
  const current = state === 'current'
  return (
    <li className={cn('relative flex gap-3', !last && 'pb-2')}>
      {/* joins this marker to the next, and fills once the step is done */}
      {!last && <span aria-hidden className={cn('absolute -bottom-3.5 left-[15px] top-[46px] w-0.5 rounded-full', state === 'done' ? 'bg-success-ink/70' : 'bg-gray-100')} />}
      <span
        aria-hidden
        className={cn(
          'mt-3 grid size-8 shrink-0 place-items-center rounded-full',
          state === 'done' ? 'bg-success-ink text-white' : current ? 'bg-action text-white ring-4 ring-primary-100' : 'border border-line bg-surface text-muted',
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className={cn('min-w-0 flex-1 rounded-[1rem] border px-3.5 py-3', current ? 'border-primary-150 bg-primary-50/70' : 'border-transparent')}>
        <div className="flex items-center justify-between gap-2">
          <p id={titleId} className="text-[15px] font-semibold leading-5 text-ink">
            {title}
          </p>
          {state === 'done' && <span className="text-xs font-medium text-success-ink">Done</span>}
        </div>
        <p className="mt-0.5 text-[13px] leading-5 text-muted">{body}</p>
        {children}
        {action && (
          <Button size="sm" variant={current ? 'primary' : 'outline'} className={cn('mt-3 whitespace-nowrap', current && 'w-full sm:w-auto sm:min-w-32')} onClick={onAction} aria-describedby={titleId}>
            {action}
          </Button>
        )}
      </div>
    </li>
  )
}

export function SetupProgressModal({ open, onOpenChange, onboarding, onOpenWizard }: Props) {
  const navigate = useNavigate()
  const progress = onboarding?.progress
  const list = onboarding?.setupChecklist
  const kyc = KYC_STEP[kycState(onboarding?.kycStatus)] ?? KYC_NEW
  const verified = Boolean(progress?.kycCompleted)
  const setupDone = Boolean(progress?.setupCompleted)
  const doneCount = 1 + Number(verified) + Number(setupDone)
  const parts = [
    { label: 'Income', icon: Banknote, done: Boolean(list?.salaryDateSet) },
    { label: 'Wallets', icon: PiggyBank, done: Boolean(list?.hasWallet) },
    { label: 'Recipients', icon: Users, done: Boolean(list?.hasBeneficiary) },
    { label: 'Rules', icon: Split, done: Boolean(list?.hasSplitRule) },
  ]

  const verify = () => {
    onOpenChange(false)
    navigate('/kyc')
  }
  const setUp = () => {
    onOpenChange(false)
    onOpenWizard()
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="md" align="left" title="Complete your setup">
      <div className="flex items-center gap-4 rounded-[1.25rem] border border-primary-100 bg-gradient-to-br from-primary-50 to-surface p-4">
        <ProgressRing percent={progress?.percent ?? 0} size={80} label="Account setup progress" />
        <div className="min-w-0">
          <p className="font-display text-base font-bold text-ink">{doneCount} of 3 steps done</p>
          <p className="mt-1 text-[13px] leading-5 text-muted">
            {verified ? 'Finish the last steps to unlock automatic salary splitting.' : 'Verify your account to upgrade to Tier 2, unlock splitting and get a dedicated account number.'}
          </p>
        </div>
      </div>

      <ol className="mt-4">
        <Step icon={UserRound} title="Signup Account" body="Create your Paysplit account" state="done" />
        <Step icon={ShieldCheck} title="Complete KYC" body={verified ? 'Your identity is verified' : kyc.body} state={verified ? 'done' : 'current'} action={verified ? undefined : kyc.action} onAction={verify} />
        <Step
          icon={ListChecks}
          title="Setup Checklist"
          body="Add salary source and set your first rule"
          state={setupDone ? 'done' : verified ? 'current' : 'next'}
          action={setupDone ? undefined : list?.salaryDateSet ? 'Continue' : 'Start'}
          onAction={setUp}
          last
        >
          {!setupDone && (
            <ul aria-label="Checklist" className="mt-2 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
              {parts.map((p) => (
                <li key={p.label} className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium', p.done ? 'bg-success-ink text-white' : 'border border-line bg-surface text-muted')}>
                  <p.icon className="size-3.5" aria-hidden />
                  {p.label}
                  <span className="sr-only">{p.done ? ', done' : ', to do'}</span>
                </li>
              ))}
            </ul>
          )}
        </Step>
      </ol>
    </Modal>
  )
}
