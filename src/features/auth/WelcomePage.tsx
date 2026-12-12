import { ArrowRight, ListChecks, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from './auth-context'
import { AuthCard, AuthLayout } from './AuthLayout'

const steps = [
  { icon: ShieldCheck, title: 'Profile & identity verification', body: 'Confirm who you are with your BVN or NIN and a quick selfie.' },
  { icon: ListChecks, title: 'Setup checklist', body: 'Add your income, wallets, recipients and your first split rule.' },
]

export default function WelcomePage() {
  const { user } = useAuth()
  return (
    <AuthLayout>
      <AuthCard title={`Welcome${user ? `, ${user.firstName}` : ''}!`} subtitle="Your account is ready. Two quick steps unlock automatic salary splitting.">
        <ol className="mb-6 flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step.title} className="flex items-start gap-3 rounded-control bg-panel p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-100 text-primary-800">
                <step.icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </p>
                <p className="mt-0.5 text-[13px] text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="/dashboard" className="sm:flex-1">
            <Button variant="outline" size="lg" fullWidth>
              Go to Dashboard
            </Button>
          </Link>
          <Link to="/kyc" className="sm:flex-1">
            <Button size="lg" fullWidth>
              Continue to KYC <ArrowRight className="size-4" aria-hidden />
            </Button>
          </Link>
        </div>
      </AuthCard>
    </AuthLayout>
  )
}
