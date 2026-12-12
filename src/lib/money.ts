/**
 * All money in the app is an integer number of kobo (1 NGN = 100 kobo), exactly as the API sends it.
 * We never do arithmetic on floats: user input is parsed from a string straight into integer kobo.
 */

const wholeFormatter = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 })
const fractionFormatter = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 85000000 -> "₦850,000"; 150050 -> "₦1,500.50" */
export function formatKobo(kobo: number | null | undefined, options: { signed?: boolean } = {}): string {
  const value = kobo ?? 0
  const abs = Math.abs(value)
  const hasFraction = abs % 100 !== 0
  const body = (hasFraction ? fractionFormatter : wholeFormatter).format(abs / 100)
  const sign = value < 0 ? '-' : options.signed && value > 0 ? '+' : ''
  return `${sign}₦${body}`
}

/** "1,500.5" -> 150050. Returns null when the text is not a valid naira amount (max 2 decimals). */
export function nairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const [whole, fraction = ''] = cleaned.split('.')
  const kobo = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(kobo) ? kobo : null
}

/** 150050 -> "1500.50" (for pre-filling an input) */
export function koboToNairaInput(kobo: number): string {
  const whole = Math.trunc(kobo / 100)
  const fraction = kobo % 100
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, '0')}`
}

/** Percentages: "12.5" -> 12.5, only up to 2 decimals, in (0, 100]. */
export function parsePercent(input: string): number | null {
  const cleaned = input.replace(/[%\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const value = Number(cleaned)
  return value > 0 && value <= 100 ? value : null
}

/** Percentage of a kobo amount, rounded down so allocations can never exceed the base. */
export function percentOfKobo(kobo: number, percent: number): number {
  // percent has at most 2 decimals, so work in basis points (integer maths)
  const basisPoints = Math.round(percent * 100)
  return Math.floor((kobo * basisPoints) / 10000)
}

/** 1250000000 -> "₦12.5M"; 450000 -> "₦4.5K"; 99900 -> "₦999". For chart axes only. */
export function formatCompactKobo(kobo: number): string {
  const naira = Math.abs(kobo) / 100
  const sign = kobo < 0 ? '-' : ''
  const compact = (value: number, suffix: string) => `${sign}₦${Number(value.toFixed(1))}${suffix}`
  if (naira >= 1_000_000_000) return compact(naira / 1_000_000_000, 'B')
  if (naira >= 1_000_000) return compact(naira / 1_000_000, 'M')
  if (naira >= 1_000) return compact(naira / 1_000, 'K')
  return `${sign}₦${Math.round(naira)}`
}
