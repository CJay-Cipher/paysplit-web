/**
 * Holds the in-progress sign-up: the email (kept in sessionStorage so a reload keeps it)
 * and the short-lived setup token (memory only, never written to disk).
 */
const EMAIL_KEY = 'paysplit.signup.email'
let setupToken: string | null = null

export const signupFlow = {
  getEmail(): string {
    try {
      return sessionStorage.getItem(EMAIL_KEY) ?? ''
    } catch {
      return ''
    }
  },
  setEmail(value: string): void {
    try {
      sessionStorage.setItem(EMAIL_KEY, value)
    } catch {
      // Storage unavailable: fine, the person can retype it.
    }
  },
  getSetupToken(): string | null {
    return setupToken
  },
  setSetupToken(value: string | null): void {
    setupToken = value
  },
  reset(): void {
    setupToken = null
    try {
      sessionStorage.removeItem(EMAIL_KEY)
    } catch {
      // ignore
    }
  },
}
