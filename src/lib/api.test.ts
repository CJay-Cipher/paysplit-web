import { ApiError, request, setUnauthorizedHandler } from './api'
import { clearToken, setToken } from './session'

function respond(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })))
}

describe('request: 401 handling', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setUnauthorizedHandler(null)
    clearToken()
  })

  it('signs the user out on a 401 from a signed-in request', async () => {
    setToken('t', false)
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    respond(401, { message: 'Unauthorized' })
    await expect(request('/wallets')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('keeps the session when a 401 only means "wrong input" (change password)', async () => {
    setToken('t', false)
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    respond(401, { message: 'Current password is incorrect' })
    await expect(request('/auth/password/change', { method: 'POST', body: {}, keepSessionOn401: true })).rejects.toMatchObject({ status: 401, message: 'Current password is incorrect' })
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
