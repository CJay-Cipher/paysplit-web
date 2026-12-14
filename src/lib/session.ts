/**
 * Session token storage.
 * - The token lives in memory and in sessionStorage (cleared when the tab closes).
 * - If the user ticks "Remember for 30 days" it is kept in localStorage instead.
 * The API uses bearer tokens (no cookies / refresh token), so we keep the exposure small:
 * no token in URLs, never logged, cleared on logout and on any 401.
 * The admin dashboard keeps its own token, so an admin session and a customer session never mix.
 */
const KEY = 'paysplit.token'
const ADMIN_KEY = 'paysplit.admin.token'

function safe<T>(fn: () => T): T | null {
  try {
    return fn()
  } catch {
    return null
  }
}

const WELCOMED = 'paysplit.welcomed'

/** Whether this sign-in has had its welcome, so it shows once and not on every visit. */
export const wasWelcomed = (): boolean => safe(() => sessionStorage.getItem(WELCOMED)) === '1'
export const markWelcomed = (): void => void safe(() => sessionStorage.setItem(WELCOMED, '1'))
const forgetWelcome = () => safe(() => sessionStorage.removeItem(WELCOMED))

function tokenStore(key: string) {
  let memory: string | null = null
  const forget = () => {
    safe(() => sessionStorage.removeItem(key))
    safe(() => localStorage.removeItem(key))
  }
  return {
    get(): string | null {
      if (memory) return memory
      memory = safe(() => sessionStorage.getItem(key)) ?? safe(() => localStorage.getItem(key))
      return memory
    },
    set(token: string, remember: boolean): void {
      memory = token
      forget()
      safe(() => (remember ? localStorage : sessionStorage).setItem(key, token))
    },
    /** A new token for the same sign-in (after a password change): it stays where the old one was kept. */
    replace(token: string): void {
      this.set(token, safe(() => localStorage.getItem(key)) !== null)
    },
    clear(): void {
      memory = null
      forget()
    },
  }
}

const customer = tokenStore(KEY)
const admin = tokenStore(ADMIN_KEY)

export const getToken = (): string | null => customer.get()
export function setToken(token: string, remember: boolean): void {
  forgetWelcome()
  customer.set(token, remember)
}
export const replaceToken = (token: string): void => customer.replace(token)
export function clearToken(): void {
  forgetWelcome()
  customer.clear()
}

export const getAdminToken = (): string | null => admin.get()
export const setAdminToken = (token: string, remember: boolean): void => admin.set(token, remember)
export const replaceAdminToken = (token: string): void => admin.replace(token)
export const clearAdminToken = (): void => admin.clear()
