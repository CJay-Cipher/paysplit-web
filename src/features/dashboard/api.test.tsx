import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { splitRunKey } from '@/features/splits/api'
import { stubFetch } from '@/test/render'
import { useRunSplit } from './api'

describe('useRunSplit', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps the run the server replies with, so the result needs no second request', async () => {
    const skipped = [{ ruleName: 'Rent', reason: 'insufficient_funds', amount: 200 }]
    const fetch = stubFetch(200, { id: 'r1', status: 'partial', toWallets: 100, toBeneficiaries: 0, skipped, transactions: [] })
    const client = new QueryClient()
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const { result } = renderHook(() => useRunSplit(), { wrapper })

    await act(() => result.current.mutateAsync())

    expect(client.getQueryData(splitRunKey('r1'))).toMatchObject({ totalAmount: 100, skippedRules: [{ name: 'Rent', requested: 200 }] })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
