import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearToken, setToken } from '@/lib/session'
import { renderWithProviders, stubFetch } from '@/test/render'
import { IncomeForm } from './IncomeForm'

describe('IncomeForm', () => {
  beforeEach(() => setToken('t', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearToken()
  })

  it('asks for every field before saving', async () => {
    const fetchSpy = stubFetch(200, {})
    renderWithProviders(<IncomeForm />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save salary details' }))
    expect(await screen.findByText('Enter your employer or income source')).toBeInTheDocument()
    expect(screen.getByText(/Enter your monthly salary/)).toBeInTheDocument()
    expect(screen.getByText('Choose the day you are usually paid')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('shows the API message when saving fails', async () => {
    stubFetch(400, { message: 'Monthly amount is too low' })
    const user = userEvent.setup()
    renderWithProviders(<IncomeForm income={{ employerName: 'Acme Ltd', monthlyAmount: 50_000_000, paydayDay: 25 }} />)
    await user.click(screen.getByRole('button', { name: 'Save salary details' }))
    expect(await screen.findByText('Monthly amount is too low')).toBeInTheDocument()
  })

  it('sends the salary in kobo when an existing income is re-saved', async () => {
    const fetchSpy = stubFetch(200, { employerName: 'Acme Ltd', monthlyAmount: 50_000_000, paydayDay: 25 })
    const onSaved = vi.fn()
    renderWithProviders(<IncomeForm income={{ employerName: 'Acme Ltd', monthlyAmount: 50_000_000, paydayDay: 25 }} onSaved={onSaved} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save salary details' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('/setup/income')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(String(init.body))).toEqual({ employerName: 'Acme Ltd', monthlyAmount: 50_000_000, paydayDay: 25 })
  })
})
