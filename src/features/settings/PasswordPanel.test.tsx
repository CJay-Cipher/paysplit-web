import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearToken, setToken } from '@/lib/session'
import { renderWithProviders, stubFetch } from '@/test/render'
import { PasswordPanel } from './PasswordPanel'

describe('PasswordPanel', () => {
  beforeEach(() => setToken('t', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearToken()
  })

  it('keeps the form closed until asked, and closes it again on Cancel', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PasswordPanel lastUpdated="2026-05-04T10:00:00Z" />)
    expect(screen.getByText('Last updated May 4, 2026')).toBeInTheDocument()
    expect(screen.queryByLabelText(/^Current password/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(screen.getByLabelText(/^Current password/)).toHaveFocus()

    const cancel = screen.getByRole('button', { name: 'Cancel' })
    expect(cancel).toHaveAttribute('aria-expanded', 'true')
    await user.click(cancel)
    expect(screen.queryByLabelText(/^Current password/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change password' })).toHaveFocus()
  })

  it('closes the form once the password has changed', async () => {
    const user = userEvent.setup()
    stubFetch(200, { message: 'ok' })
    renderWithProviders(<PasswordPanel lastUpdated={null} />)
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    await user.type(screen.getByLabelText(/^Current password/), 'OldPass#123')
    await user.type(screen.getByLabelText(/^New password/), 'NewPass#1234')
    await user.type(screen.getByLabelText(/^Confirm new password/), 'NewPass#1234')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Password changed.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByLabelText(/^Current password/)).not.toBeInTheDocument())
  })
})
