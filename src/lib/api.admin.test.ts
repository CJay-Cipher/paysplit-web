import { request, setAdminRefusedHandler, setUnauthorizedHandler } from './api'
import { clearAdminToken, clearToken, getAdminToken, getToken, replaceAdminToken, setAdminToken, setToken } from './session'

function respond(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', fn)
  return fn
}

const sentToken = (fn: ReturnType<typeof respond>) => (fn.mock.calls[0] as unknown as [string, { headers: Record<string, string> }])[1].headers.Authorization

describe('admin session', () => {
  beforeEach(() => {
    setToken('customer', false)
    setAdminToken('boss', false)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    setAdminRefusedHandler(null)
    setUnauthorizedHandler(null)
    clearToken()
    clearAdminToken()
  })

  it('sends the admin token on admin requests and the customer token on the rest', async () => {
    let fetchSpy = respond(200, {})
    await request('/admin/me', { auth: 'admin' })
    expect(sentToken(fetchSpy)).toBe('Bearer boss')
    fetchSpy = respond(200, {})
    await request('/wallets')
    expect(sentToken(fetchSpy)).toBe('Bearer customer')
  })

  it.each([401, 403] as const)('ends only the admin session when an admin request gets %i', async (status) => {
    const refused = vi.fn()
    const signedOut = vi.fn()
    setAdminRefusedHandler(refused)
    setUnauthorizedHandler(signedOut)
    respond(status, { message: 'no' })
    await expect(request('/admin/overview', { auth: 'admin' })).rejects.toMatchObject({ status })
    expect(refused).toHaveBeenCalledWith(status)
    expect(signedOut).not.toHaveBeenCalled()
    expect(getAdminToken()).toBeNull()
    expect(getToken()).toBe('customer')
  })

  it('keeps a replaced token where the old one was', () => {
    setAdminToken('remembered', true)
    replaceAdminToken('fresh')
    expect(localStorage.getItem('paysplit.admin.token')).toBe('fresh')
    expect(sessionStorage.getItem('paysplit.admin.token')).toBeNull()

    setAdminToken('tab-only', false)
    replaceAdminToken('fresh-2')
    expect(sessionStorage.getItem('paysplit.admin.token')).toBe('fresh-2')
    expect(localStorage.getItem('paysplit.admin.token')).toBeNull()
  })
})
