import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Paged } from '@/features/destinations/api'
import { toActivity } from '@/features/destinations/normalize'
import { renderWithProviders } from '@/test/render'
import { LedgerTable } from './LedgerTable'
import { toTransaction, type Transaction } from './normalize'

const items = [
  toTransaction({ id: 't1', signedAmount: -25_000_00, type: 'wallet', description: 'Split to Rent', reference: 'PAY-1', wallet: { name: 'Rent', category: { name: 'Housing' } } }),
  toTransaction({ id: 't2', signedAmount: 500_000_00, type: 'salary', description: 'Salary from Acme', reference: 'PAY-2' }),
]

const query = { isPending: false, isError: false, isPlaceholderData: false, data: { items, pagination: { total: 2, page: 1, limit: 10, pages: 1 } } } as unknown as UseQueryResult<Paged<Transaction>>

describe('LedgerTable', () => {
  it('shows destination, category and signed amount, and opens a row', async () => {
    const onSelect = vi.fn()
    renderWithProviders(<LedgerTable query={query} onPageChange={() => {}} onSelect={onSelect} emptyTitle="None" emptyDescription="None" />)
    const table = within(screen.getByRole('table', { name: 'Transactions' }))
    expect(table.getByText('Housing')).toBeInTheDocument()
    // No category from the API: the kind of transaction stands in.
    expect(table.getByText('Salary')).toBeInTheDocument()
    expect(table.getByText('-₦25,000')).toBeInTheDocument()
    expect(table.getByText('+₦500,000')).toBeInTheDocument()

    await userEvent.click(table.getByRole('button', { name: 'View details: Rent' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    await userEvent.click(table.getByText('PAY-2'))
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 't2' }))
  })

  it('takes history rows that have no type, under their own name', () => {
    const rows = [toActivity({ id: 'a1', amount: 500_00, reference: 'PAY-3', walletName: 'Rent' })]
    const history = { ...query, data: { items: rows, pagination: { total: 1, page: 1, limit: 8, pages: 1 } } } as unknown as UseQueryResult<Paged<Transaction>>
    renderWithProviders(<LedgerTable query={history} onPageChange={() => {}} onSelect={() => {}} caption="Wallet activity" noun="entries" emptyTitle="None" emptyDescription="None" />)
    expect(screen.getByRole('table', { name: 'Wallet activity' })).toBeInTheDocument()
    expect(screen.getByText(/of 1 entries/)).toBeInTheDocument()
  })
})
