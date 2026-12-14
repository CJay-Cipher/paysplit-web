import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'

/** Lists one bank, and answers each account lookup with the next reply in turn. */
function stubLookups(...replies: [number, object][]) {
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('/banks')) return Response.json([{ code: '011', name: 'First Bank' }])
    if (url.endsWith('/categories')) return Response.json([])
    const [status, body] = replies.shift()!
    return Response.json(body, { status })
  })
  vi.stubGlobal('fetch', fetch)
}

async function lookUp() {
  renderWithProviders(<BeneficiaryFormModal open onOpenChange={() => {}} />)
  await userEvent.click(screen.getByRole('combobox', { name: /bank/i }))
  await userEvent.click(await screen.findByRole('option', { name: 'First Bank' }))
  await userEvent.type(screen.getByRole('textbox', { name: /account number/i }), '3135458209')
}

describe('BeneficiaryFormModal account lookup', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('says the service is down, not that the details are wrong, and lets you try again', async () => {
    stubLookups([503, { code: 'BANK_LOOKUP_UNAVAILABLE', message: 'x' }], [200, { accountName: 'Ada Obi' }])
    await lookUp()

    expect(await screen.findByText(/Bank lookup is unavailable/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /account number/i })).toHaveFocus()
  })

  it.each([
    ['ACCOUNT_NOT_FOUND', /No account with this number/],
    ['UNKNOWN_BANK', /cannot look up accounts at this bank/],
  ])('explains %s without offering the same try again', async (code, text) => {
    stubLookups([422, { code, message: 'x' }])
    await lookUp()

    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })
})
