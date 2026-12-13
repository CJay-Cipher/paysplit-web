import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/render'
import { toProfile } from './normalize'
import { ProfileCard } from './ProfileCard'

const profile = (kycStatus: string) =>
  toProfile({ user: { id: 'u1', firstName: 'Ada', lastName: 'Demo', email: 'ada@example.com', kycStatus }, accountId: 'PS-0001', memberSince: '2026-05-04T10:00:00Z', tier: 1 })

const show = (kycStatus: string) => renderWithProviders(<ProfileCard profile={profile(kycStatus)} />)

describe('ProfileCard', () => {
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
