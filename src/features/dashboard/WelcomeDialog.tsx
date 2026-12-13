import { ArrowRight, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { AuthCard, AuthDialog } from '@/features/auth/AuthLayout'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/cn'

// short enough to sit on one line each, so the two cards come out the same size
const steps = [
  { title: 'Verify your identity', body: 'BVN or NIN, plus a selfie.' },
  { title: 'Set up your splits', body: 'Income, wallets and rules.' },
]

/** Greets a new account over its own dashboard and shows what is left to do. */
export function WelcomeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <AuthDialog open={open} onClose={onClose} wide>
      <AuthCard
        className="bg-[linear-gradient(180deg,#e7f4fe_0,#fff_210px)]"
        title={`Welcome to Paysplit${user ? `, ${user.firstName}` : ''}`}
        subtitle="Your account is ready. Two quick steps unlock automatic salary splitting."
        mark={
          <span className="mb-3 grid size-14 animate-[pop_300ms_cubic-bezier(0.2,0.7,0.2,1)_60ms_backwards] place-items-center rounded-full bg-gradient-to-b from-primary-800 to-primary-500 text-white shadow-[0_0_0_5px_#fff,0_0_0_10px_rgb(51_167_245/0.14),0_12px_22px_-8px_rgb(10_122_197/0.55)] sm:mb-4 sm:size-20 sm:shadow-[0_0_0_8px_#fff,0_0_0_16px_rgb(51_167_245/0.14),0_16px_30px_-8px_rgb(10_122_197/0.55)]">
            <Check className="size-7 sm:size-9" strokeWidth={3} aria-hidden />
          </span>
        }
      >
        <ol className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          {steps.map(({ title, body }, i) => (
            <li key={title} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card">
              {/* the list already numbers these for screen readers; only the step to do now is filled */}
              <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold', i === 0 ? 'bg-action text-white' : 'bg-primary-50 text-action-ink')}>
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-5 text-ink">{title}</p>
                <p className="text-[13px] leading-5 text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-col-reverse gap-2.5 sm:mt-5 sm:flex-row sm:gap-3">
          <Button variant="outline" size="lg" className="sm:flex-1" onClick={onClose}>
            Go to Dashboard
          </Button>
          <Button size="lg" className="sm:flex-1" onClick={() => navigate('/kyc')}>
            Continue to KYC <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      </AuthCard>
    </AuthDialog>
  )
}
