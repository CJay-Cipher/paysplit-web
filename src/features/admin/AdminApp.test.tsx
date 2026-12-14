import { render, screen } from '@testing-library/react'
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
