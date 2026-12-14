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

// The pages load on demand. Fetching them first keeps a slow first import out of each test's one-second wait.
beforeAll(async () => {
  await Promise.all([import('./AdminOverviewPage'), import('./SalaryPaymentsPage'), import('./UsersPage'), import('./UserDetailPage'), import('./AdminSettingsPage')])
}, 30_000)

describe('admin dashboard access', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAdminToken()
  })

  it('asks a visitor to sign in, then returns them to the page they wanted', async () => {
    mockApi({ 'POST /admin/auth/login': [200, { accessToken: 'boss' }], 'GET /admin/me': [200, me] })
    open('/admin/settings')
    expect(await screen.findByRole('heading', { name: 'Welcome back!' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in as user' })).toHaveAttribute('href', '/login')
    await logIn('Right#12345')
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Marcus')).toBeInTheDocument()
    // The logo link is named by the words it shows.
    expect(screen.getByRole('link', { name: /paysplit\s*admin\s*overview/i })).toHaveAttribute('href', '/admin/overview')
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

describe('admin users', () => {
  const list = (data: unknown[]) => ({ data, pagination: { total: data.length, page: 1, limit: 10, pages: 1 } })
  const account = { bankName: 'Access Bank', accountNumber: '6123456373', status: 'active' }
  const users = [
    { id: 'u1', firstName: 'Samuel', lastName: 'Osie', email: 's@example.com', kycStatus: 'approved', salaryAccount: account },
    { id: 'u2', firstName: 'Fatima', lastName: 'Bello', email: 'f@example.com', kycStatus: 'action_required' },
  ]
  const replies: Record<string, [number, unknown]> = {
    'GET /admin/me': [200, me],
    'GET /admin/overview': [200, { totalUsers: 2, verifiedUsers: 1 }],
    'GET /admin/users': [200, list(users)],
    'GET /admin/users/u1/split-rules': [200, list([{ id: 'r1', name: 'Rent savings', priority: 1, method: 'percentage', value: 20, status: 'active', wallet: { name: 'Rent' } }])],
  }

  beforeEach(() => setAdminToken('boss', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAdminToken()
  })

  it('offers the salary review only to eligible users, and says why not for the rest', async () => {
    mockApi(replies)
    open('/admin/users')
    expect((await screen.findAllByRole('button', { name: 'Review salary for Samuel Osie' })).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Review salary for Fatima Bello' })).not.toBeInTheDocument()
    expect(screen.getAllByText('Identity not verified yet').length).toBeGreaterThan(0)
  })

  it('reviews the account and active rules, and is plain that nothing can be sent', async () => {
    mockApi(replies)
    open('/admin/users')
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'Review salary for Samuel Osie' }))[0])
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Rent savings')).toBeInTheDocument()
    expect(within(dialog).getByText('******6373 NGN')).toBeInTheDocument()
    expect(within(dialog).getByText("Salary can't be sent from here yet.")).toBeInTheDocument()
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('asks the server for the filter a tile stands for', async () => {
    const api = mockApi(replies)
    open('/admin/users')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /Pending Verification/ }))
    await vi.waitFor(() => expect(api.mock.calls.some(([url]) => url.includes('verification=unverified'))).toBe(true))
    expect(screen.getByRole('tab', { name: 'Unverified' })).toHaveAttribute('aria-selected', 'true')
  })

  it('finds a user from the header search', async () => {
    mockApi(replies)
    open('/admin/settings')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Search' }))
    await user.type(screen.getByRole('combobox'), 'sam')
    expect(await screen.findByRole('option', { name: /Samuel Osie/ })).toBeInTheDocument()
  })
})

describe('one user', () => {
  const list = (data: unknown[]) => ({ data, pagination: { total: data.length, page: 1, limit: 8, pages: 1 } })
  const replies: Record<string, [number, unknown]> = {
    'GET /admin/me': [200, me],
    'GET /admin/users/u1': [200, { id: 'u1', firstName: 'Samuel', lastName: 'Osie', email: 's@example.com', kycStatus: 'approved', salaryDay: 25 }],
    'GET /admin/users/u1/wallets': [200, [{ id: 'w1', name: 'Rent', balance: 5000000 }]],
    'GET /admin/users/u1/beneficiaries': [200, list([{ id: 'b1', accountName: 'Ngozi Okafor', accountNumber: '0123454857', category: { name: 'Family' } }])],
    'GET /admin/users/u1/split-rules': [200, list([{ id: 'r1', name: 'Rent savings', priority: 1, method: 'percentage', value: 20, status: 'active', walletId: 'w1' }])],
    'GET /admin/users/u1/transactions': [200, list([])],
    'GET /admin/users/u1/verification': [200, { bvn: '22212344821', checklist: [{ label: 'BVN', status: 'approved' }] }],
  }

  beforeEach(() => setAdminToken('boss', false))
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAdminToken()
  })

  it('sums the person up and opens the tab behind a figure', async () => {
    mockApi(replies)
    open('/admin/users/u1')
    expect(await screen.findByRole('heading', { name: 'Samuel Osie' })).toBeInTheDocument()
    expect(await screen.findByText('25th of month')).toBeInTheDocument()
    expect(await screen.findByText('Across 1 category')).toBeInTheDocument()
    expect(await screen.findByText('No transactions yet')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: /Active Wallet/ }))
    expect(await screen.findByRole('heading', { name: 'Rent' })).toBeInTheDocument()
    expect(await screen.findByText('20% of salary')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /View wallet/ })).not.toBeInTheDocument()
  })

  it('keeps identity numbers masked on the profile tab', async () => {
    mockApi(replies)
    open('/admin/users/u1?tab=profile')
    expect(await screen.findByText('******4821')).toBeInTheDocument()
    expect(screen.queryByText('22212344821')).not.toBeInTheDocument()
  })

  it('says so when there is no such user', async () => {
    mockApi({ 'GET /admin/me': [200, me], 'GET /admin/users/nobody': [404, { message: 'User not found' }] })
    open('/admin/users/nobody')
    expect(await screen.findByRole('heading', { name: 'User not found' })).toBeInTheDocument()
  })
})
