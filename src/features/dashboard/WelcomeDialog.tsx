import { ArrowRight, ShieldCheck, Split } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/features/auth/auth-context'
import { SetupSteps } from './SetupSteps'
import { SuccessMark } from './SuccessMark'

const steps = [
  { icon: ShieldCheck, title: 'Verify your identity', body: 'Your ID, plus a selfie.' },
  { icon: Split, title: 'Set up your splits', body: 'Income, wallets and rules.' },
]

/** Greets a new account over its own dashboard and shows what is left to do. */
export function WelcomeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      size="md"
      closeOnOutside={false}
      quietFocus
      title={`Welcome to Paysplit${user ? `, ${user.firstName}` : ''}`}
      description="Your account is ready. Two quick steps unlock automatic salary splitting."
      mark={<SuccessMark />}
    >
      <SetupSteps steps={steps} />
      <Button size="lg" className="mt-5 w-full" onClick={() => navigate('/kyc')}>
        Continue to KYC <ArrowRight className="size-4" aria-hidden />
      </Button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full rounded-control text-sm font-medium text-muted hover:bg-gray-50 hover:text-ink">
        I'll do this later
      </button>
    </Modal>
  )
}
