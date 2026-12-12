/**
 * Tolerant readers for API objects whose exact field names are not documented in the OpenAPI file.
 * Each takes a list of candidate keys (most likely first), so if the API uses a different name
 * the fix is a one-word change in one place (the feature's `normalize.ts`), not in the UI.
 */
export type Raw = Record<string, unknown>

export function isRaw(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function str(raw: Raw, ...keys: string[]): string | null {
  for (const key of keys) {
    const v = raw[key]
    if (typeof v === 'string' && v.length > 0) return v
    if (typeof v === 'number') return String(v)
  }
  return null
}

export function num(raw: Raw, ...keys: string[]): number | null {
  for (const key of keys) {
    const v = raw[key]
    if (typeof v === 'number' && Number.isFinite(v)) return v
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v)
  }
  return null
}

export function obj(raw: Raw, ...keys: string[]): Raw | null {
  for (const key of keys) {
    const v = raw[key]
    if (isRaw(v)) return v
  }
  return null
}
