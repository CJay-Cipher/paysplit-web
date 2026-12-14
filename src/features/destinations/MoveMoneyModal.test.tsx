import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { useWallet } from './api'
import { MoveMoneyModal } from './MoveMoneyModal'

/** Moves the money, then keeps the dialog open by never finishing one of the reloads that follow. */
function stubServer() {
  let balance = 100_000
  const calls = { wallet: 0, account: 0 }
  const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), 'http://localhost').pathname
    if (path.endsWith('/move') && init?.method === 'POST') {
      balance -= 60_000
      return Promise.resolve(reply({}))
    }
    if (path.endsWith('/wallets/w1')) {
      calls.wallet += 1
      return Promise.resolve(reply({ id: 'w1', name: 'Rent', balance }))
    }
    calls.account += 1
    return calls.account > 1 ? new Promise<Response>(() => {}) : Promise.resolve(reply({ status: 'active', bankName: 'Sample Bank', balance: 0 }))
  }))
  return calls
}

/** The dialog gets its wallet from a query, as on the wallet page, so a reload changes it. */
function OnWalletPage() {
  const wallet = useWallet('w1')
  return wallet.data ? <MoveMoneyModal open onOpenChange={() => {}} wallet={wallet.data} /> : null
}

describe('MoveMoneyModal while moving', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps showing the balance the move was made from', async () => {
    const calls = stubServer()
    const user = userEvent.setup()
    renderWithProviders(<OnWalletPage />)

    await user.type(await screen.findByRole('textbox', { name: /Amount/ }), '600')
    await user.click(screen.getByRole('button', { name: 'Review' }))
    const after = () => screen.getByText('Wallet balance after').nextElementSibling?.textContent
    const shown = after()
    await user.click(screen.getByRole('button', { name: 'Confirm move' }))

    // the wallet has come back with the money gone, and the dialog is still open
    await waitFor(() => expect(calls.wallet).toBe(2))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(shown).toContain('400')
    expect(after()).toBe(shown)
  })
})
