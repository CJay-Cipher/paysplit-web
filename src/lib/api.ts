import type { ZodType } from 'zod'
import { API_BASE_URL, API_PREFIX } from './env'
import { clearAdminToken, clearToken, getAdminToken, getToken } from './session'

export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'contract'

/** Every failure in the app is an ApiError, so screens only have one thing to handle. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number
  /** Machine-readable business code from the API, e.g. DESTINATION_HAS_RULE */
  readonly code?: string
  /** All validation messages the API returned (it can return several) */
  readonly messages: string[]

  constructor(init: { kind: ApiErrorKind; status?: number; code?: string; messages?: string[]; message: string }) {
    super(init.message)
    this.name = 'ApiError'
    this.kind = init.kind
    this.status = init.status ?? 0
    this.code = init.code
    this.messages = init.messages ?? [init.message]
  }

  get isNetwork() {
    return this.kind === 'network' || this.kind === 'timeout'
  }
  get isServer() {
    return this.status >= 500
  }
}

/** 'session' is the signed-in customer, 'admin' the signed-in admin. They hold separate tokens. */
type Auth = 'session' | 'admin' | 'none' | { token: string }
type Query = Record<string, string | number | boolean | undefined | null>

export interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  form?: FormData
  query?: Query
  auth?: Auth
  schema?: ZodType<T>
  signal?: AbortSignal
  timeoutMs?: number
  /** A 401 here means "wrong input" (e.g. wrong current password), not "session expired": do not sign the user out. */
  keepSessionOn401?: boolean
}

let onUnauthorized: (() => void) | null = null
/** Called once when a signed-in request gets a 401 (token expired or revoked). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

let onAdminRefused: ((status: 401 | 403) => void) | null = null
/** Called when an admin request is refused for who is asking: token expired (401) or not an admin account (403). */
export function setAdminRefusedHandler(handler: ((status: 401 | 403) => void) | null) {
  onAdminRefused = handler
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(`${API_BASE_URL}${API_PREFIX}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

function authHeader(auth: Auth): Record<string, string> {
  if (auth === 'none') return {}
  const token = auth === 'session' ? getToken() : auth === 'admin' ? getAdminToken() : auth.token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function send(path: string, opts: RequestOptions<unknown>): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort('timeout'), opts.timeoutMs ?? 20_000)
  opts.signal?.addEventListener('abort', () => controller.abort(opts.signal?.reason))
  const headers: Record<string, string> = { Accept: 'application/json', ...authHeader(opts.auth ?? 'session') }
  let body: BodyInit | undefined
  if (opts.form) body = opts.form
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }
  try {
    return await fetch(buildUrl(path, opts.query), { method: opts.method ?? 'GET', headers, body, signal: controller.signal })
  } catch (error) {
    if (controller.signal.aborted && controller.signal.reason === 'timeout') {
      throw new ApiError({ kind: 'timeout', message: 'The request took too long. Please try again.' })
    }
    if (opts.signal?.aborted) throw error
    throw new ApiError({ kind: 'network', message: "We couldn't reach PaySplit. Check your connection and try again." })
  } finally {
    clearTimeout(timeout)
  }
}

async function toApiError(response: Response, signedInAs: 'session' | 'admin' | null): Promise<ApiError> {
  let payload: { message?: string | string[]; code?: string } | null = null
  try {
    payload = await response.json()
  } catch {
    // Body was empty or not JSON: fall back to a status-based message.
  }
  const messages = Array.isArray(payload?.message) ? payload.message : payload?.message ? [payload.message] : []
  if (response.status === 401 && signedInAs === 'session') {
    clearToken()
    onUnauthorized?.()
  }
  if (signedInAs === 'admin' && (response.status === 401 || response.status === 403)) {
    clearAdminToken()
    onAdminRefused?.(response.status)
  }
  return new ApiError({
    kind: 'http',
    status: response.status,
    code: payload?.code,
    messages: messages.length ? messages : [defaultMessage(response.status)],
    message: messages[0] ?? defaultMessage(response.status),
  })
}

function defaultMessage(status: number): string {
  if (status === 429) return 'Too many attempts. Please wait a moment and try again.'
  if (status >= 500) return 'Something went wrong on our side. Please try again shortly.'
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return "You don't have permission to do that."
  if (status === 404) return "We couldn't find what you were looking for."
  return 'Something went wrong. Please try again.'
}

export async function request<T = unknown>(path: string, opts: RequestOptions<T> = {}): Promise<T> {
  const response = await send(path, opts)
  const auth = opts.auth ?? 'session'
  if (!response.ok) throw await toApiError(response, (auth === 'session' || auth === 'admin') && !opts.keepSessionOn401 ? auth : null)
  if (response.status === 204) return undefined as T
  const text = await response.text()
  const json = text ? JSON.parse(text) : undefined
  if (!opts.schema) return json as T
  const parsed = opts.schema.safeParse(json)
  if (!parsed.success) {
    if (import.meta.env.DEV) console.warn(`[api] unexpected response shape for ${path}`, parsed.error.issues, json)
    throw new ApiError({ kind: 'contract', message: 'We got an unexpected response from the server. Please try again.' })
  }
  return parsed.data
}

/** Download a file (CSV statement). Returns the blob and a suggested file name. */
export async function download(path: string, query?: Query): Promise<{ blob: Blob; filename: string }> {
  const response = await send(path, { query, auth: 'session', timeoutMs: 60_000 })
  if (!response.ok) throw await toApiError(response, 'session')
  const disposition = response.headers.get('content-disposition') ?? ''
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  return { blob: await response.blob(), filename: match?.[1] ?? 'paysplit-statement.csv' }
}

/** A short, human message for any error, for use in toasts and inline error states. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  return error instanceof ApiError ? error.message : fallback
}
