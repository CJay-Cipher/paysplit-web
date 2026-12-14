import { screen } from '@testing-library/react'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import { renderWithProviders, stubFetch } from '@/test/render'
import { RuleFormModal } from './RuleFormModal'

const unverified: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: { kycStatus: 'action_required' } as AuthState['onboarding'],
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

describe('RuleFormModal', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows no form to someone who is not verified, as the server would refuse to save it', () => {
    const fetch = stubFetch(200, {})
    renderWithProviders(
      <AuthContext.Provider value={unverified}>
        <RuleFormModal open onOpenChange={() => {}} />
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('button', { name: 'Go to verification' })).toBeInTheDocument()
    expect(screen.getByText(/cannot create split rules until you are verified/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
})
