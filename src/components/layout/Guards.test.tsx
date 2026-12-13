import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import { PublicOnly } from './Guards'

const signedIn: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: null,
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

function visit(path: string) {
  render(
    <AuthContext.Provider value={signedIn}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<PublicOnly />}>
            <Route path="/signup/password" element={<p>Password form</p>} />
            <Route path="/login" element={<p>Login form</p>} />
          </Route>
          <Route path="/welcome" element={<p>Welcome screen</p>} />
          <Route path="/dashboard" element={<p>Dashboard screen</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('PublicOnly', () => {
  it('sends someone who just chose a password to the welcome screen', () => {
    visit('/signup/password')
    expect(screen.getByText('Welcome screen')).toBeInTheDocument()
  })

  it('sends any other signed-in visitor to the dashboard', () => {
    visit('/login')
    expect(screen.getByText('Dashboard screen')).toBeInTheDocument()
  })
})
