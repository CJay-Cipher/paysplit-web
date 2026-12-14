import { ApiError, errorMessage } from '@/lib/api'

/** Plain-language messages for the business errors "Run split now" can return. */
export function runSplitError(error: unknown): { message: string; action?: 'rules' | 'account' } {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'SALARY_ACCOUNT_NOT_ACTIVE':
        // Unverified people never get this far, so it is the account itself that is not ready.
        return { message: 'Your salary account is not active yet. Check its status, then try again.', action: 'account' }
      case 'NO_ACTIVE_RULES':
        return { message: 'You have no active split rules. Create a rule (or switch a paused one on) and try again.', action: 'rules' }
      case 'NOTHING_TO_SPLIT':
        return { message: 'There is no money in your salary account to split right now.' }
    }
  }
  return { message: errorMessage(error) }
}

export function simulateError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'SIMULATION_DISABLED') return 'Demo credits are switched off on this server.'
    if (error.code === 'KYC_REQUIRED') return 'Finish identity verification before adding a demo credit.'
  }
  return errorMessage(error)
}

/** "Unavailable" is what the API says until a salary account is active and rules exist. */
export function fundStatusLabel(status: 'funded' | 'insufficient' | 'unavailable'): { label: string; tone: 'success' | 'warning' | 'neutral' } {
  if (status === 'funded') return { label: 'Funded', tone: 'success' }
  if (status === 'insufficient') return { label: 'Low funds', tone: 'warning' }
  return { label: 'Not available', tone: 'neutral' }
}
