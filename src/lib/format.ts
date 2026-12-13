import { format, isValid, parseISO } from 'date-fns'

/** Lagos is UTC+1 all year (no DST), which is the time zone the API uses for dates. */
const LAGOS = 'Africa/Lagos'

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = typeof value === 'string' ? parseISO(value) : value
  return isValid(date) ? date : null
}

function inLagos(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: LAGOS, ...options }).format(date)
}

/** "Nov 21, 2025" */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return '-'
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: LAGOS, month: 'short', day: 'numeric', year: 'numeric' }).format(date)
  return parts
}

/** "November 2025" */
export function formatMonthYear(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('en-US', { timeZone: LAGOS, month: 'long', year: 'numeric' }).format(date)
}

/** "Nov 21, 2025 | 12:00 PM" */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return '-'
  const time = new Intl.DateTimeFormat('en-US', { timeZone: LAGOS, hour: 'numeric', minute: '2-digit' }).format(date)
  return `${formatDate(date)} | ${time}`
}

/** "Saturday, December 25th, 2025" style greeting date */
export function formatLongDate(date: Date = new Date()): { weekday: string; rest: string } {
  const weekday = inLagos(date, { weekday: 'long' })
  const day = Number(inLagos(date, { day: 'numeric' }))
  const month = new Intl.DateTimeFormat('en-US', { timeZone: LAGOS, month: 'long' }).format(date)
  const year = inLagos(date, { year: 'numeric' })
  return { weekday: `${weekday}`, rest: `${month} ${ordinal(day)}, ${year}` }
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export function greeting(date: Date = new Date()): string {
  const hour = Number(inLagos(date, { hour: 'numeric', hour12: false }))
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

/** YYYY-MM-DD, as the API expects for from/to filters */
export function toApiDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function initials(first?: string | null, last?: string | null): string {
  return `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || '?'
}

/** Today's calendar date in Lagos, as a Date at local noon (safe to feed to date-fns). */
export function lagosToday(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: LAGOS, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const [y, m, d] = parts.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
