import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthContext, type AuthState } from '@/features/auth/auth-context'

const signedIn: AuthState = {
  status: 'authenticated',
  user: null,
  onboarding: null,
  startSession: () => {},
  setOnboarding: () => {},
  signOut: async () => {},
  refresh: async () => {},
}

/** Renders a component with the providers the app wraps every page in (query cache, router, auth, toasts). */
export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AuthContext.Provider value={signedIn}>
          <ToastProvider>{ui}</ToastProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Replaces fetch with a stub that answers every call with the given status and JSON body. */
export function stubFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', fn)
  return fn
}
