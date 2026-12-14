import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'
import { renderWithProviders, stubFetch } from '@/test/render'
import { RulesTable } from './RulesTable'

const unverified: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: { kycStatus: 'action_required' } as AuthState['onboarding'],
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

const data = [
  { id: 'r1', name: 'Rent savings', priority: 1, destinationType: 'wallet', walletId: 'w1', destinationName: 'Rent', method: 'percentage', value: 20, status: 'active' },
  { id: 'r2', name: 'Allowance', priority: 2, destinationType: 'beneficiary', beneficiary: { id: 'b1', accountName: 'Ngozi', bankName: 'GTBank' }, method: 'fixed', value: 5_000_000, status: 'paused' },
]

describe('RulesTable', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('names each destination and pauses or activates from the row', async () => {
    const fetch = stubFetch(200, { data, pagination: { total: 2, page: 1, limit: 8, pages: 1 } })
    renderWithProviders(<RulesTable onAdd={() => {}} onEdit={() => {}} />)

    const table = within(await screen.findByRole('table', { name: 'Split rules in priority order' }))
    expect(table.getByText('Rent (wallet)')).toBeInTheDocument()
    expect(table.getByText('Ngozi (GTBank)')).toBeInTheDocument()
    expect(table.getByText('20%')).toBeInTheDocument()
    expect(table.getByRole('button', { name: 'Activate Allowance' })).toBeInTheDocument()

    await userEvent.click(table.getByRole('button', { name: 'Pause Rent savings' }))
    const patch = fetch.mock.calls.map((c) => c as unknown as [string, RequestInit]).find(([, init]) => init.method === 'PATCH')
    expect(patch?.[0]).toContain('/split-rules/r1')
    expect(patch?.[1].body).toBe(JSON.stringify({ status: 'paused' }))
  })

  it('will not activate a rule for someone who is not verified, and says why', async () => {
    const fetch = stubFetch(200, { data, pagination: { total: 2, page: 1, limit: 8, pages: 1 } })
    renderWithProviders(
      <AuthContext.Provider value={unverified}>
        <RulesTable onAdd={() => {}} onEdit={() => {}} />
      </AuthContext.Provider>,
    )

    const table = within(await screen.findByRole('table', { name: 'Split rules in priority order' }))
    await userEvent.click(table.getByRole('button', { name: 'Activate Allowance (verify your identity first)' }))

    expect(screen.getByText('Verify your identity to activate this rule.')).toBeInTheDocument()
    expect(fetch.mock.calls.filter((c) => (c as unknown as [string, RequestInit])[1].method === 'PATCH')).toEqual([])
  })
})
