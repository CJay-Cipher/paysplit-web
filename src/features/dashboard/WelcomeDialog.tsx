import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/features/auth/auth-context'

const steps = [
  { title: 'Verify your identity', body: 'BVN or NIN, plus a selfie.' },
  { title: 'Set up your splits', body: 'Income, wallets and rules.' },
]

const appear = 'animate-[pop_420ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]'

/** A tick that draws itself inside two soft halos, with a few flecks around it. */
function SuccessMark() {
  return (
    <span aria-hidden className="relative mb-6 mt-2 grid size-16 place-items-center">
      <span className={`${appear} absolute -inset-4 rounded-full bg-primary-500/[0.07]`} style={{ animationDelay: '120ms' }} />
      <span className={`${appear} absolute -inset-2 rounded-full bg-primary-500/[0.14]`} style={{ animationDelay: '60ms' }} />
      <span className={`${appear} relative grid size-16 place-items-center rounded-full bg-gradient-to-br from-primary-400 to-action shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_24px_-12px_rgb(10_122_197/0.8)]`}>
        <svg viewBox="0 0 24 24" className="size-8 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength="100" strokeDasharray="100 100" className="ring-in" style={{ animationDelay: '220ms' }} />
        </svg>
      </span>
      <span className={`${appear} absolute -right-6 top-0 size-2 rounded-full bg-warning`} style={{ animationDelay: '420ms' }} />
      <span className={`${appear} absolute -left-7 top-5 size-1.5 rounded-full bg-success`} style={{ animationDelay: '480ms' }} />
      <span className={`${appear} absolute -bottom-1 -right-7 size-1.5 rounded-full bg-primary-500`} style={{ animationDelay: '540ms' }} />
    </span>
  )
}

/** Greets a new account over its own dashboard and shows what is left to do. */
export function WelcomeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      size="sm"
      title={`Welcome to Paysplit${user ? `, ${user.firstName}` : ''}`}
      description="Your account is ready. Two quick steps unlock automatic salary splitting."
      mark={<SuccessMark />}
    >
      {/* one quiet panel, not two cards: these are things to read, and only the buttons should look pressable */}
      <ol className="divide-y divide-line rounded-2xl bg-panel px-4">
        {steps.map(({ title, body }, i) => (
          <li key={title} className="flex items-center gap-3 py-3">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-100 text-[13px] font-semibold text-action-ink">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-5 text-ink">{title}</p>
              <p className="text-[13px] leading-5 text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
      {/* the next step is where the keyboard starts */}
      <Button size="lg" className="mt-5 w-full" autoFocus onClick={() => navigate('/kyc')}>
        Continue to KYC <ArrowRight className="size-4" aria-hidden />
      </Button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full rounded-control text-sm font-medium text-muted hover:bg-gray-50 hover:text-ink">
        I'll do this later
      </button>
    </Modal>
  )
}
