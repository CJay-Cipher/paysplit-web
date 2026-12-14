import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

/** Saves the rule, then keeps the dialog open by never finishing one of the reloads that follow. */
function stubServer() {
  const rules: unknown[] = []
  const calls = { ruleLists: 0, walletLists: 0 }
  const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  const pageOf = (data: unknown[]) => reply({ data, pagination: { total: data.length, page: 1, limit: 100, pages: 1 } })
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), 'http://localhost').pathname
    if (path.endsWith('/split-rules/summary')) {
      const total = rules.length ? 36000000 : 0
      return Promise.resolve(reply({ baselineSalary: 60000000, totalAllocated: total }))
    }
    if (path.endsWith('/split-rules')) {
      if (init?.method === 'POST') {
        rules.push({ id: 'r1', name: 'Holiday', priority: 1, destinationType: 'wallet', walletId: 'w1', method: 'percentage', value: 60, status: 'active' })
        return Promise.resolve(reply(rules[0]))
      }
      calls.ruleLists += 1
      return Promise.resolve(pageOf(rules))
    }
    if (path.endsWith('/wallets')) {
      calls.walletLists += 1
      return calls.walletLists > 1 ? new Promise<Response>(() => {}) : Promise.resolve(reply([{ id: 'w1', name: 'Holiday', balance: 0 }]))
    }
    return Promise.resolve(pageOf([]))
  }))
  return calls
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

  it('does not check the form against the rule it has just saved', async () => {
    const calls = stubServer()
    const user = userEvent.setup()
    renderWithProviders(<RuleFormModal open onOpenChange={() => {}} preset={{ kind: 'wallet', id: 'w1' }} />)

    await user.type(await screen.findByRole('textbox', { name: /Rule name/ }), 'Holiday')
    await user.type(screen.getByRole('textbox', { name: /Percentage of salary/ }), '60')
    await user.click(screen.getByRole('button', { name: 'Activate Split Rule' }))

    // the rules and totals have come back with the new rule in them, and the dialog is still open
    await waitFor(() => expect(calls.ruleLists).toBe(2))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByText(/already has a rule/)).not.toBeInTheDocument()
    expect(screen.queryByText(/more than you have left/)).not.toBeInTheDocument()
    expect(screen.getByText(/stays unallocated afterwards/)).toBeInTheDocument()
  })
})
