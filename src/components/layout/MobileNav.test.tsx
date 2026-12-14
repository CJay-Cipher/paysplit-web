import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import { renderWithProviders } from '@/test/render'
import { MobileNav } from './MobileNav'

describe('MobileNav', () => {
  it('opens a menu panel with every main link, then closes after choosing one', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MobileNav unread={3} onSignOut={() => undefined} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const panel = screen.getByRole('dialog', { name: 'Menu' })
    for (const name of ['Dashboard', 'Transactions', 'Destinations', 'Split Rules']) {
      expect(panel).toHaveTextContent(name)
    }
    expect(screen.getByText('unread')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Transactions' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes with Escape and runs the sign-out callback', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    renderWithProviders(<MobileNav unread={0} onSignOut={onSignOut} />)
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })

  it('offers verification only to someone who still needs it', async () => {
    const user = userEvent.setup()
    const auth = (kycStatus: string): AuthState => ({
      status: 'authenticated',
      user: null,
      onboarding: { kycStatus } as AuthState['onboarding'],
      startSession: () => {},
      setOnboarding: () => {},
      signOut: async () => {},
      refresh: async () => {},
    })
    const menu = (kycStatus: string) => (
      <AuthContext.Provider value={auth(kycStatus)}>
        <MobileNav unread={0} onSignOut={() => undefined} />
      </AuthContext.Provider>
    )

    const { unmount } = renderWithProviders(menu('action_required'))
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('link', { name: /Verify identity/ })).toHaveAttribute('href', '/kyc')
    unmount()

    renderWithProviders(menu('approved'))
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.queryByRole('link', { name: /Verify identity/ })).toBeNull()
  })
})
