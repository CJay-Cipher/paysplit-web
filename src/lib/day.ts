import { parseISO } from 'date-fns'

/** 'yyyy-MM-dd' to a Date at local noon (so time zones can never shift the day), or null when empty or invalid. */
export function parseDay(value: string | undefined): Date | null {
  if (!value) return null
  const d = parseISO(value)
  if (Number.isNaN(d.getTime())) return null
  d.setHours(12, 0, 0, 0)
  return d
}
