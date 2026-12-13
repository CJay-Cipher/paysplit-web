/**
 * Session token storage.
 * - The token lives in memory and in sessionStorage (cleared when the tab closes).
 * - If the user ticks "Remember for 30 days" it is kept in localStorage instead.
 * The API uses bearer tokens (no cookies / refresh token), so we keep the exposure small:
 * no token in URLs, never logged, cleared on logout and on any 401.
 */
const KEY = 'paysplit.token'
let memoryToken: string | null = null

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

export function getToken(): string | null {
  if (memoryToken) return memoryToken
  memoryToken = safe(() => sessionStorage.getItem(KEY)) ?? safe(() => localStorage.getItem(KEY))
  return memoryToken
}

export function setToken(token: string, remember: boolean): void {
  memoryToken = token
  forgetWelcome()
  safe(() => sessionStorage.removeItem(KEY))
  safe(() => localStorage.removeItem(KEY))
  safe(() => (remember ? localStorage : sessionStorage).setItem(KEY, token))
}

export function clearToken(): void {
  memoryToken = null
  forgetWelcome()
  safe(() => sessionStorage.removeItem(KEY))
  safe(() => localStorage.removeItem(KEY))
}
