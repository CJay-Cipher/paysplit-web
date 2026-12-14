import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import type { Onboarding } from '@/features/auth/schemas'
import { WelcomeBackDialog } from './WelcomeBackDialog'

const auth: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: null,
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

const unfinished = (verified: boolean, kycStatus = verified ? 'approved' : 'not_started'): Onboarding => ({
  emailVerified: true,
  passwordSet: true,
  profileCompleted: true,
  kycStatus,
  kyc: { identityStatus: kycStatus, livenessStatus: kycStatus },
  setupChecklist: { salaryDateSet: true, hasWallet: false, hasBeneficiary: true, hasSplitRule: false, completed: false },
  progress: { signupCompleted: true, kycCompleted: verified, setupCompleted: false, percent: verified ? 70 : 30 },
})

function show(onboarding: Onboarding) {
  const onClose = vi.fn()
  const onContinueSetup = vi.fn()
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<WelcomeBackDialog open onClose={onClose} onboarding={onboarding} onContinueSetup={onContinueSetup} />} />
          <Route path="/kyc" element={<p>Identity check</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return { onClose, onContinueSetup, user: userEvent.setup() }
}

describe('WelcomeBackDialog', () => {
  it('sends someone not yet verified to identity verification', async () => {
    const { user } = show(unfinished(false))
    await user.click(screen.getByRole('button', { name: 'Continue to KYC' }))
    expect(screen.getByText('Identity check')).toBeInTheDocument()
  })

  it('names what is still missing and reopens setup once verified', async () => {
    const { user, onClose, onContinueSetup } = show(unfinished(true))
    expect(screen.getByText('Still to add: a wallet and a split rule.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue setup' }))
    expect(onClose).toHaveBeenCalled()
    expect(onContinueSetup).toHaveBeenCalled()
  })

  it('opens without any button looking already chosen', () => {
    show(unfinished(true))
    expect(screen.getByRole('dialog')).toHaveFocus()
  })

  it('moves on to setup while identity is under review', () => {
    show(unfinished(false, 'pending_review'))
    expect(screen.getByText('We are reviewing your details.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue setup' })).toBeInTheDocument()
  })
})
