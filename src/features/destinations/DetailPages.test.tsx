import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Navigate, Route, Routes } from 'react-router-dom'
import { renderWithProviders } from '@/test/render'
import BeneficiaryDetailPage from './BeneficiaryDetailPage'
import WalletDetailPage from './WalletDetailPage'

/** Serves one item until it is deleted, then says it is gone. */
function stubServer(path: string, item: object) {
  const calls = { item: 0 }
  let deleted = false
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost').pathname
    if (init?.method === 'DELETE') {
      deleted = true
      return reply({})
    }
    if (url.endsWith(`${path}/transactions`)) return reply({ data: [], pagination: { total: 0, page: 1, limit: 8, pages: 1 } })
    if (!url.endsWith(path)) return reply({})
    calls.item += 1
    return deleted ? reply({ message: 'Not found' }, 404) : reply(item)
  }))
  return calls
}

const cases = [
  { kind: 'wallet', path: '/wallets/w1', page: <WalletDetailPage />, item: { id: 'w1', name: 'Rent', balance: 0 }, remove: 'Delete Rent', confirm: 'Delete wallet' },
  { kind: 'recipient', path: '/beneficiaries/b1', page: <BeneficiaryDetailPage />, item: { id: 'b1', accountName: 'Ngozi Okafor', status: 'active' }, remove: 'Delete Ngozi Okafor', confirm: 'Delete recipient' },
]

describe('detail pages after a delete', () => {
  afterEach(() => vi.unstubAllGlobals())

  // asking again would put "We couldn't load this wallet" on the page just before it is left
  it.each(cases)('does not ask for the deleted $kind again', async ({ path, page, item, remove, confirm }) => {
    const calls = stubServer(path, item)
    const user = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/" element={<Navigate to={path} replace />} />
        <Route path={path.replace(/[^/]+$/, ':id')} element={page} />
        <Route path="/destinations" element={<p>The list</p>} />
      </Routes>,
    )

    await user.click(await screen.findByRole('button', { name: remove }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: confirm }))

    expect(await screen.findByText('The list')).toBeInTheDocument()
    expect(calls.item).toBe(1)
  })
})
