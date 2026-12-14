import { useAuth } from '@/features/auth/auth-context'
import { isKycApproved } from './status'

/** True once we know the person is not verified. The server refuses money actions and account lookups until then. */
export function useIdentityLocked(): boolean {
  const { onboarding } = useAuth()
  return onboarding !== null && !isKycApproved(onboarding.kycStatus)
}
