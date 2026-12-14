import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { useAuth } from '@/features/auth/auth-context'
import { kycState } from './status'

const LEAD: Record<string, string> = {
  pending_review: 'We are still checking your identity.',
  rejected: 'Your identity check did not pass.',
  action_required: 'Your identity check is not finished.',
  reverify: 'You need to verify your identity again.',
}

/**
 * Explains a restriction before it surprises anyone: until KYC is approved the backend blocks
 * money movement, so screens that lead to it say what is on hold and what to do next.
 * Shows nothing once the person is verified (or while their status is still loading).
 */
export function KycNotice({ restricted, className }: { restricted: string; className?: string }) {
  const { onboarding } = useAuth()
  if (!onboarding) return null
  const state = kycState(onboarding.kycStatus)
  if (state === 'approved') return null
  const lead = LEAD[state] ?? 'Your identity is not verified yet.'
  return (
    <div role="note" className={cn('flex items-start gap-3 rounded-[1rem] border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-warning-ink', className)}>
      <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p>
        <span className="font-medium">{lead}</span> {restricted}{' '}
        <Link to="/kyc" className="whitespace-nowrap font-medium underline underline-offset-2">
          {state === 'pending_review' ? 'View verification status' : 'Go to verification'}
        </Link>
      </p>
    </div>
  )
}
