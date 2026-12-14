import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setUnauthorizedHandler } from '@/lib/api'
import { clearToken, setToken, getToken } from '@/lib/session'
import { renderWithProviders, stubFetch } from '@/test/render'
import { ChangePasswordForm } from './ChangePasswordForm'

async function fill(current: string, next: string, confirm: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/^Current password/), current)
  await user.type(screen.getByLabelText(/^New password/), next)
  await user.type(screen.getByLabelText(/^Confirm new password/), confirm)
  await user.click(screen.getByRole('button', { name: 'Change password' }))
}

describe('ChangePasswordForm', () => {
  beforeEach(() => setToken('t', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    setUnauthorizedHandler(null)
    clearToken()
  })

  it('does not call the API when the confirmation does not match', async () => {
    const fetchSpy = stubFetch(200, {})
    renderWithProviders(<ChangePasswordForm />)
    await fill('OldPass#123', 'NewPass#1234', 'Different#1234')
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses a new password that equals the current one', async () => {
    const fetchSpy = stubFetch(200, {})
    renderWithProviders(<ChangePasswordForm />)
    await fill('SamePass#123', 'SamePass#123', 'SamePass#123')
    expect(await screen.findByText(/must be different from your current one/)).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('shows a clear message, and keeps the user signed in, when the current password is wrong', async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    stubFetch(401, { message: 'Unauthorized' })
    renderWithProviders(<ChangePasswordForm />)
    await fill('WrongPass#123', 'NewPass#1234', 'NewPass#1234')
    expect(await screen.findByText('Your current password is not correct.')).toBeInTheDocument()
    await waitFor(() => expect(onUnauthorized).not.toHaveBeenCalled())
  })

  it('sends the three fields the API expects on success', async () => {
    const fetchSpy = stubFetch(200, { message: 'ok' })
    renderWithProviders(<ChangePasswordForm />)
    await fill('OldPass#123', 'NewPass#1234', 'NewPass#1234')
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1))
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('/auth/password/change')
    expect(JSON.parse(String(init.body))).toEqual({ currentPassword: 'OldPass#123', newPassword: 'NewPass#1234', confirmPassword: 'NewPass#1234' })
    expect(await screen.findByText('Password changed.')).toBeInTheDocument()
  })

  it('keeps the new token the API hands back, so the next request is not refused', async () => {
    stubFetch(200, { accessToken: 'fresh-token' })
    renderWithProviders(<ChangePasswordForm />)
    await fill('OldPass#123', 'NewPass#1234', 'NewPass#1234')
    await screen.findByText('Password changed.')
    expect(getToken()).toBe('fresh-token')
  })
})
