import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'

const countrySchema = z.object({
  code: z.string(),
  name: z.string(),
  dialCode: z.string(),
  region: z.enum(['nigeria', 'international']),
})
export type Country = z.infer<typeof countrySchema>
export type Region = Country['region']

/** The list `GET /kyc/countries` returns, kept here so the form works before it arrives or if it fails. */
export const COUNTRIES: Country[] = [
  { code: 'NG', name: 'Nigeria', dialCode: '+234', region: 'nigeria' },
  { code: 'GH', name: 'Ghana', dialCode: '+233', region: 'international' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', region: 'international' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', region: 'international' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', region: 'international' },
  { code: 'US', name: 'United States', dialCode: '+1', region: 'international' },
]

export function useCountries(): Country[] {
  const query = useQuery({
    queryKey: ['kyc', 'countries'],
    queryFn: () => request('/kyc/countries', { schema: z.array(countrySchema).min(1) }),
    staleTime: Infinity,
  })
  return query.data ?? COUNTRIES
}

/** What a mobile number looks like after the dial code, per country. The API checks it again. */
const PHONES: Record<string, { pattern: RegExp; example: string }> = {
  NG: { pattern: /^[789]\d{9}$/, example: '803 456 7890' },
  GH: { pattern: /^\d{9}$/, example: '24 123 4567' },
  KE: { pattern: /^\d{9}$/, example: '712 345 678' },
  ZA: { pattern: /^\d{9}$/, example: '71 123 4567' },
  GB: { pattern: /^\d{10}$/, example: '7400 123456' },
  US: { pattern: /^\d{10}$/, example: '201 555 0123' },
}
export const phoneExample = (code: string) => PHONES[code]?.example ?? ''

/** The part after the dial code, whether it was typed as 0803…, 803… or +234803…. */
export function nationalNumber(input: string, dialCode: string): string {
  const compact = input.replace(/[^\d+]/g, '')
  const rest = compact.startsWith(dialCode) ? compact.slice(dialCode.length) : compact
  return rest.replace(/\D/g, '').replace(/^0/, '')
}

export function isValidPhone(input: string, country: Country): boolean {
  const pattern = PHONES[country.code]?.pattern ?? /^\d{6,14}$/
  return pattern.test(nationalNumber(input, country.dialCode))
}
