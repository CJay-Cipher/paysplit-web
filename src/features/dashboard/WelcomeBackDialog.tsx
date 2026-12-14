import { ArrowRight, ShieldCheck, Split } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/features/auth/auth-context'
import type { Onboarding } from '@/features/auth/schemas'
import { ProgressRing } from './ProgressRing'
import { SetupSteps } from './SetupSteps'

interface Props {
  open: boolean
  onClose: () => void
  onboarding: Onboarding
  onContinueSetup: () => void
}

/** "a, b and c" */
const inWords = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

/** For someone coming back with setup unfinished: how far they got, and the one thing to do next. */
export function WelcomeBackDialog({ open, onClose, onboarding, onContinueSetup }: Props) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { progress, setupChecklist: list, kycStatus } = onboarding

  const verified = progress.kycCompleted
  const reviewing = !verified && /pending|review/i.test(kycStatus)
  const missing = [!list.salaryDateSet && 'salary details', !list.hasWallet && 'a wallet', !list.hasBeneficiary && 'a recipient', !list.hasSplitRule && 'a split rule'].filter((item) => item !== false)
  // while identity is being reviewed there is nothing to do about it, so setup comes next
  const setupNext = verified || (reviewing && !progress.setupCompleted)

  const next = () => {
    onClose()
    if (setupNext) onContinueSetup()
    else navigate('/kyc')
  }

  return (
    <Modal
      open={open}
      onOpenChange={(value) => !value && onClose()}
      size="md"
      closeOnOutside={false}
      quietFocus
      title={`Welcome back${user ? `, ${user.firstName}` : ''}`}
      description="Pick up where you left off."
      mark={
        <div className="mb-3">
          <ProgressRing percent={progress.percent} size={84} label="Account setup progress" />
        </div>
      }
    >
      <SetupSteps
        steps={[
          { icon: ShieldCheck, title: 'Verify your identity', body: verified ? 'Your identity is verified.' : reviewing ? 'We are reviewing your details.' : 'Your ID, plus a selfie.', done: verified },
          { icon: Split, title: 'Set up your splits', body: progress.setupCompleted ? 'All set.' : missing.length ? `Still to add: ${inWords(missing)}.` : 'Almost there.', done: progress.setupCompleted },
        ]}
      />
      <Button size="lg" className="mt-5 w-full" onClick={next}>
        {setupNext ? 'Continue setup' : reviewing ? 'Check my verification' : 'Continue to KYC'} <ArrowRight className="size-4" aria-hidden />
      </Button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full rounded-control text-sm font-medium text-muted hover:bg-gray-50 hover:text-ink">
        I'll do this later
      </button>
    </Modal>
  )
}
