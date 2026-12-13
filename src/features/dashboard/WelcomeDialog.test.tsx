import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import { WelcomeDialog } from './WelcomeDialog'

const auth: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: null,
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

function show(onClose = () => {}) {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<WelcomeDialog open onClose={onClose} />} />
          <Route path="/kyc" element={<p>Identity check</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('WelcomeDialog', () => {
  it('leads on to identity verification', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: 'Continue to KYC' }))
    expect(screen.getByText('Identity check')).toBeInTheDocument()
  })

  it('can be put aside', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    show(onClose)
    await user.click(screen.getByRole('button', { name: "I'll do this later" }))
    expect(onClose).toHaveBeenCalled()
  })
})
