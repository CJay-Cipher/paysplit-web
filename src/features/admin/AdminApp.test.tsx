import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/components/ui/Toast'
import { clearAdminToken, getAdminToken, getToken, setAdminToken } from '@/lib/session'
import AdminApp from './AdminApp'

const me = { id: 'a1', firstName: 'Marcus', lastName: 'Vance', email: 'marcus@example.com', role: 'super_admin' }

function mockApi(replies: Record<string, [number, unknown]>) {
  const fn = vi.fn(async (input: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${new URL(input).pathname.replace('/api/v1', '')}`
    const [status, body] = replies[key] ?? [404, { message: 'Not found' }]
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

function open(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/*" element={<AdminApp />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function logIn(password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'marcus@example.com')
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('admin dashboard access', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAdminToken()
  })

  it('asks a visitor to sign in, then returns them to the page they wanted', async () => {
    mockApi({ 'POST /admin/auth/login': [200, { accessToken: 'boss' }], 'GET /admin/me': [200, me] })
    open('/admin/settings')
    expect(await screen.findByRole('heading', { name: 'Welcome back!' })).toBeInTheDocument()
    await logIn('Right#12345')
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Marcus')).toBeInTheDocument()
    expect(getAdminToken()).toBe('boss')
    // It never becomes a customer session.
    expect(getToken()).toBeNull()
  })

  it('shows the refusal on the form when the details are wrong', async () => {
    mockApi({ 'POST /admin/auth/login': [401, { message: 'Invalid email or password' }] })
    open('/admin/login')
    await screen.findByRole('heading', { name: 'Welcome back!' })
    await logIn('wrong')
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
    expect(getAdminToken()).toBeNull()
  })

  it('sends an account without admin access back to sign in', async () => {
    setAdminToken('customer-token', false)
    mockApi({ 'GET /admin/me': [403, { message: 'Not an admin account' }] })
    open('/admin/settings')
    expect(await screen.findByText("That account doesn't have admin access.")).toBeInTheDocument()
    expect(getAdminToken()).toBeNull()
  })

  it('offers a retry, not the sign-in form, when the server is down', async () => {
    setAdminToken('boss', false)
    mockApi({ 'GET /admin/me': [500, {}] })
    open('/admin/settings')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(getAdminToken()).toBe('boss')
  })
})

describe('admin overview', () => {
  const list = (data: unknown[]) => ({ data, pagination: { total: data.length, page: 1, limit: 5, pages: 1 } })
  const payment = { reference: 'pay-sal-1', amount: 85000000, status: 'success', user: { id: 'u1', firstName: 'Samuel', lastName: 'Osie', email: 's@example.com' } }

  beforeEach(() => setAdminToken('boss', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAdminToken()
  })

  it('shows the totals and the newest records, and opens a payment', async () => {
    mockApi({
      'GET /admin/me': [200, me],
      'GET /admin/overview': [200, { totalUsers: 8, verifiedUsers: 5, totalSalaryPaid: 5561250000 }],
      'GET /admin/users': [200, list([{ id: 'u1', firstName: 'Samuel', lastName: 'Osie', email: 's@example.com', kycStatus: 'approved' }])],
      'GET /admin/salary-payments': [200, list([payment])],
      'GET /admin/salary-payments/pay-sal-1': [200, { ...payment, providerReference: 'MNFY-9' }],
    })
    open('/admin/overview')
    expect(await screen.findByText('₦55,612,500')).toBeInTheDocument()
    expect(screen.getByText('63% verification rate')).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'View payment to Samuel Osie' }))[0])
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('MNFY-9')).toBeInTheDocument()
    expect(within(dialog).getByText('No split results were returned for this payment.')).toBeInTheDocument()
  })

  it('keeps the rest of the page when the totals fail', async () => {
    mockApi({ 'GET /admin/me': [200, me], 'GET /admin/overview': [500, {}], 'GET /admin/users': [200, list([])], 'GET /admin/salary-payments': [200, list([])] })
    open('/admin/overview')
    expect(await screen.findByText("We couldn't load the totals")).toBeInTheDocument()
    expect(await screen.findByText('No users yet')).toBeInTheDocument()
    expect(screen.getByText('No salary payments yet')).toBeInTheDocument()
  })
})
