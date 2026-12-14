import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { RunSplitDialog } from './RunSplitDialog'

/** Runs the split, then keeps the dialog open by never finishing one of the reloads that follow. */
function stubServer() {
  let balance = 100_000
  const calls = { rules: 0, account: 0 }
  const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), 'http://localhost').pathname
    if (path.endsWith('/split-runs') && init?.method === 'POST') {
      balance -= 80_000
      return Promise.resolve(reply({ id: 's1', transactions: [] }))
    }
    if (path.endsWith('/salary-account')) {
      calls.account += 1
      return Promise.resolve(reply({ status: 'active', balance }))
    }
    calls.rules += 1
    const rule = { id: 'r1', name: 'Rent savings', priority: 1, destinationType: 'wallet', walletId: 'w1', method: 'fixed', value: 80_000, status: 'active' }
    return calls.rules > 1 ? new Promise<Response>(() => {}) : Promise.resolve(reply({ data: [rule], pagination: { total: 1, page: 1, limit: 100, pages: 1 } }))
  }))
  return calls
}

describe('RunSplitDialog while running', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps showing the figures the split was confirmed on', async () => {
    const calls = stubServer()
    const user = userEvent.setup()
    renderWithProviders(<RunSplitDialog open onOpenChange={() => {}} />)

    await screen.findByText('Will run')
    const figure = (label: string) => screen.getByText(label).nextElementSibling?.textContent
    const shown = figure('In your account')
    await user.click(screen.getByRole('button', { name: 'Run split' }))

    // the account has come back with the money gone, and the dialog is still open
    await waitFor(() => expect(calls.account).toBe(2))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(figure('In your account')).toBe(shown)
    expect(screen.getByText('Will run')).toBeInTheDocument()
    expect(screen.queryByText('Skipped, insufficient funds')).not.toBeInTheDocument()
  })
})
