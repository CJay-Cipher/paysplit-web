import { ArrowRight, Check, Star } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from './auth-context'
import LandingPage from '@/features/landing/LandingPage'
import { AuthCard, AuthDialog } from './AuthLayout'

const steps = [
  { title: 'Profile & identity verification', body: 'Your BVN or NIN, and a quick selfie.' },
  { title: 'Setup checklist', body: 'Income, wallets, recipients and your first split rule.' },
]

export default function WelcomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <>
      <LandingPage />
      <AuthDialog open wide fadeIn={false}>
      <AuthCard
        title={`Welcome to Paysplit${user ? `, ${user.firstName}` : ''}`}
        subtitle="Your account is ready. Two quick steps unlock automatic salary splitting."
        mark={
          <span className="mb-4 grid size-20 animate-[pop_520ms_cubic-bezier(0.2,0.7,0.2,1)_200ms_backwards] place-items-center rounded-full bg-gradient-to-b from-primary-800 to-primary-500 text-white ring-8 ring-primary-50">
            <Check className="size-9" strokeWidth={3} aria-hidden />
          </span>
        }
      >
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-line p-4">
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-primary-50 px-2.5 text-xs font-medium text-action-ink">
                <Star className="size-3" aria-hidden /> Step {i + 1}
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">{step.title}</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" size="lg" className="sm:flex-1" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>
          <Button size="lg" className="sm:flex-1" onClick={() => navigate('/kyc')}>
            Continue to KYC <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      </AuthCard>
      </AuthDialog>
    </>
  )
}
