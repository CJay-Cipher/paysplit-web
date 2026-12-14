import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders, stubFetch } from '@/test/render'
import { toProfile } from './normalize'
import { ProfileCard } from './ProfileCard'

const profile = (kycStatus: string) =>
  toProfile({ user: { id: 'u1', firstName: 'Ada', lastName: 'Demo', email: 'ada@example.com', kycStatus }, accountId: 'PS-0001', memberSince: '2026-05-04T10:00:00Z', tier: 1 })

const show = (kycStatus: string) => renderWithProviders(<ProfileCard profile={profile(kycStatus)} />)

describe('ProfileCard', () => {
  it('asks before removing the photo, and only then removes it', async () => {
    const fetch = stubFetch(200, {})
    const user = userEvent.setup()
    renderWithProviders(<ProfileCard profile={{ ...profile('approved'), profileImageUrl: 'https://example.com/me.png' }} />)

    await user.click(screen.getByRole('button', { name: 'Remove photo' }))
    expect(screen.getByRole('dialog', { name: 'Remove photo?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Remove photo' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove photo' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me/profile-image'), expect.objectContaining({ method: 'DELETE' }))
  })

  it('shows the account facts and no verification link once verified', () => {
    show('approved')
    expect(screen.getByRole('heading', { name: 'Ada Demo' })).toBeInTheDocument()
    expect(screen.getByText('Tier 1')).toBeInTheDocument()
    expect(screen.getByText('PS-0001')).toBeInTheDocument()
    expect(screen.getByText('May 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add profile photo' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Verify your identity/ })).not.toBeInTheDocument()
  })

  it('links to verification when identity is not verified', () => {
    show('not_started')
    expect(screen.getByText('Not verified')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Verify your identity/ })).toHaveAttribute('href', '/kyc')
  })
})
