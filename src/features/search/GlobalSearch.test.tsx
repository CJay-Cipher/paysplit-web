import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearToken, setToken } from '@/lib/session'
import { renderWithProviders } from '@/test/render'
import GlobalSearch from './GlobalSearch'
import { buildResults } from './results'

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })

describe('GlobalSearch', () => {
  beforeEach(() => setToken('t', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearToken()
  })

  it('lists the pages before anything is typed, and filters them by what they hold', () => {
    expect(buildResults('', {}).map((r) => r.title)).toContain('Split Rules')
    expect(buildResults('password', {}).map((r) => r.title)).toEqual(['Profile & Settings'])
  })

  it('finds records and closes when one is picked with the keyboard', async () => {
    const calls: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input), 'http://x')
        calls.push(url.pathname + url.search)
        if (url.pathname.endsWith('/wallets')) return json([{ id: 'w1', name: 'Rent', balance: 2500000 }])
        return json({ data: [] })
      }),
    )
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<GlobalSearch open onOpenChange={onOpenChange} />)

    const field = screen.getByRole('combobox', { name: 'Search Paysplit' })
    expect(field).toHaveFocus()
    await user.type(field, 'rent')
    expect(await screen.findByRole('option', { name: /Rent/ })).toBeInTheDocument()
    await waitFor(() => expect(calls.some((c) => c.includes('/transactions?') && c.includes('search=rent'))).toBe(true))

    await user.keyboard('{Enter}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
