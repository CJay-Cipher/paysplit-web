import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { AccountPanel } from './AccountPanel'

/** Answers the account and profile calls; `account` is what `/salary-account` returns. */
function stubApi(account: unknown, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const isAccount = String(input).includes('/salary-account')
      return new Response(JSON.stringify(isAccount ? account : { tier: 1 }), {
        status: isAccount ? status : 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }),
  )
}

const active = { status: 'active', accountNumber: '0123456789', accountName: 'Ada Demo', bankName: 'Sample Bank' }

afterEach(() => vi.unstubAllGlobals())

describe('AccountPanel', () => {
  it('shows the salary account and tier', async () => {
    stubApi(active)
    renderWithProviders(<AccountPanel open onOpenChange={() => {}} onSignOut={() => {}} />)

    expect(await screen.findByText('0123456789')).toBeInTheDocument()
    expect(screen.getByText('Sample Bank')).toBeInTheDocument()
    expect(await screen.findByText('Tier 1')).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Your account' })).toBeInTheDocument()
  })

  it('closes itself before asking to sign out', async () => {
    stubApi(active)
    const onOpenChange = vi.fn()
    const onSignOut = vi.fn()
    renderWithProviders(<AccountPanel open onOpenChange={onOpenChange} onSignOut={onSignOut} />)

    await userEvent.click(screen.getByRole('button', { name: 'Log Out' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSignOut).toHaveBeenCalled()
  })

  it('points to verification when there is no account yet', async () => {
    stubApi({ status: 'not_created' })
    renderWithProviders(<AccountPanel open onOpenChange={() => {}} onSignOut={() => {}} />)

    expect(await screen.findByRole('link', { name: 'Go to verification' })).toBeInTheDocument()
  })

  it('offers a retry when the account cannot be loaded', async () => {
    stubApi({ message: 'nope' }, 500)
    renderWithProviders(<AccountPanel open onOpenChange={() => {}} onSignOut={() => {}} />)

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
